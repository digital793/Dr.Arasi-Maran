import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAGE_DEFINITIONS, getSiteSettings } from './cmsStore.js';

const execFileAsync = promisify(execFile);
const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = resolve(__dirname, '../..');
const CLIENT_DIR = resolve(ROOT_DIR, 'client');
const VALID_PAGES = new Map(PAGE_DEFINITIONS.map((p) => [p.slug, p]));

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input',
  'link', 'meta', 'param', 'source', 'track', 'wbr'
]);

/**
 * Remove runtime Visual Editor attributes & animation wrapper spans from HTML snippets
 * so committed source code stays clean.
 */
export function cleanHtmlForSource(rawHtml) {
  let html = String(rawHtml || '').trim();
  if (!html) return '';

  // Remove CMS runtime tracking attributes
  html = html
    .replace(/\s+data-cms-id="[^"]*"/g, '')
    .replace(/\s+data-cms-selected="[^"]*"/g, '')
    .replace(/\s+data-cms-has-img="[^"]*"/g, '')
    .replace(/\s+data-cms-hidden="[^"]*"/g, '')
    .replace(/\s+data-cms-applied="[^"]*"/g, '')
    .replace(/\s+data-cms-section-key="[^"]*"/g, '')
    .replace(/\s+data-cms-code-dirty="[^"]*"/g, '')
    .replace(/\s+contenteditable="[^"]*"/g, '');

  // Clean editor-only classes on elements
  html = html.replace(/\s+class="([^"]*)"/g, (_m, cls) => {
    const kept = cls
      .split(/\s+/)
      .filter((c) => c && !['ap-h', 'ap-t', 'ap-m', 'ap-in', 'rv', 'rv-on', 'hz-c', 'hz-bk', 'hz-pl'].includes(c));
    return kept.length ? ` class="${kept.join(' ')}"` : '';
  });

  // Unwrap animated word spans created at runtime by site-main.js
  html = html.replace(/<span class="ap-w"><span>([\s\S]*?)<\/span><\/span>/g, '$1');
  html = html.replace(/<span class="wd">([\s\S]*?)<\/span>/g, '$1');

  return html.trim();
}

/**
 * Escape text for safe regex search.
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Locate the balanced outerHTML of an element starting at openIdx in fullHtml.
 */
function findBalancedElementEnd(fullHtml, openIdx, tagName) {
  const lower = tagName.toLowerCase();
  if (VOID_TAGS.has(lower)) {
    const closeBracket = fullHtml.indexOf('>', openIdx);
    return closeBracket >= 0 ? closeBracket + 1 : -1;
  }

  const tagRe = new RegExp(`<(\\/)?${escapeRegex(lower)}(?=[\\s>/])[^>]*>`, 'gi');
  tagRe.lastIndex = openIdx;
  let depth = 0;
  let m;
  while ((m = tagRe.exec(fullHtml)) !== null) {
    const isClose = Boolean(m[1]);
    const selfClosing = !isClose && /\/>$/.test(m[0]);
    if (!isClose && !selfClosing) {
      depth++;
    } else if (isClose) {
      depth--;
      if (depth === 0) {
        return tagRe.lastIndex;
      }
    }
    if (depth === 0 && selfClosing) {
      return tagRe.lastIndex;
    }
  }
  return -1;
}

/**
 * Replace an element inside fullHtml using exact/whitespace-normalized matching
 * against cleanOriginalOuterHtml.
 */
function replaceElementInHtml(fullHtml, originalOuterHtml, newOuterHtml, sectionId = '') {
  const cleanOrig = cleanHtmlForSource(originalOuterHtml);
  const cleanNew = cleanHtmlForSource(newOuterHtml);
  if (!cleanOrig || !cleanNew) return { html: fullHtml, matched: false };

  // 1. Direct exact substring match
  const exactIdx = fullHtml.indexOf(cleanOrig);
  if (exactIdx >= 0) {
    return {
      html: fullHtml.slice(0, exactIdx) + cleanNew + fullHtml.slice(exactIdx + cleanOrig.length),
      matched: true
    };
  }

  // 2. Whitespace-tolerant regex match (ignoring attribute order/extra spaces between tags)
  const searchScope = (() => {
    if (!sectionId || sectionId === 'header' || sectionId === 'footer') {
      return { start: 0, end: fullHtml.length };
    }
    const idIdx = fullHtml.search(new RegExp(`<[^>]+\\bid=["']${escapeRegex(sectionId)}["']`, 'i'));
    if (idIdx >= 0) {
      const tagMatch = fullHtml.slice(idIdx).match(/^<([a-z0-9-]+)/i);
      const secEnd = tagMatch ? findBalancedElementEnd(fullHtml, idIdx, tagMatch[1]) : -1;
      if (secEnd > idIdx) return { start: idIdx, end: secEnd };
    }
    return { start: 0, end: fullHtml.length };
  })();

  const slice = fullHtml.slice(searchScope.start, searchScope.end);
  const tokens = cleanOrig
    .replace(/>\s+</g, '> <')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 40);

  if (tokens.length >= 2) {
    const pattern = tokens.map(escapeRegex).join('\\s*');
    try {
      const re = new RegExp(pattern, 'i');
      const m = slice.match(re);
      if (m && m.index !== undefined) {
        const tagMatch = slice.slice(m.index).match(/^<([a-z0-9-]+)/i);
        if (tagMatch) {
          const absStart = searchScope.start + m.index;
          const absEnd = findBalancedElementEnd(fullHtml, absStart, tagMatch[1]);
          if (absEnd > absStart) {
            return {
              html: fullHtml.slice(0, absStart) + cleanNew + fullHtml.slice(absEnd),
              matched: true
            };
          }
        }
      }
    } catch {
      // Fall through if regex gets too complex
    }
  }

  return { html: fullHtml, matched: false };
}

/**
 * Insert, update, or remove a custom section marker block inside client/<page>.html.
 */
function upsertCustomSectionInHtml(fullHtml, sec) {
  const secId = String(sec.sectionId || '').replace(/[^a-zA-Z0-9_-]/g, '');
  if (!secId) return fullHtml;

  const startMarker = `<!-- cms-custom-section:start:${secId} -->`;
  const endMarker = `<!-- cms-custom-section:end:${secId} -->`;
  const existingStart = fullHtml.indexOf(startMarker);
  const existingEnd = existingStart >= 0 ? fullHtml.indexOf(endMarker, existingStart) : -1;

  // Remove old block first if present
  let working = fullHtml;
  if (existingStart >= 0 && existingEnd >= 0) {
    working = (
      working.slice(0, existingStart) +
      working.slice(existingEnd + endMarker.length)
    ).replace(/\n{3,}/g, '\n\n');
  }

  if (sec.deleted) {
    return working;
  }

  const cleanSectionHtml = cleanHtmlForSource(sec.htmlContent || '');
  const cleanCss = String(sec.css || '').trim();
  const blockParts = [startMarker];
  if (cleanCss) {
    blockParts.push(`<style data-cms-style="${secId}">\n${cleanCss}\n</style>`);
  }
  blockParts.push(cleanSectionHtml);
  blockParts.push(endMarker);
  const block = `\n${blockParts.join('\n')}\n`;

  // Re-insert cleanly at existing spot if just updating content (when no reposition requested)
  if (existingStart >= 0 && !sec.reposition) {
    return working.slice(0, existingStart) + block.trim() + working.slice(existingStart);
  }

  const placement = sec.placement || 'bottom';
  const anchorId = String(sec.anchorSectionId || '').replace(/[^a-zA-Z0-9_-]/g, '');

  if (anchorId && (placement === 'before' || placement === 'after')) {
    const anchorRe = new RegExp(`<([a-z0-9-]+)\\b[^>]*\\bid=["']${escapeRegex(anchorId)}["'][^>]*>`, 'i');
    const am = working.match(anchorRe);
    if (am && am.index !== undefined) {
      if (placement === 'before') {
        return working.slice(0, am.index) + block + working.slice(am.index);
      }
      const endPos = findBalancedElementEnd(working, am.index, am[1]);
      if (endPos > am.index) {
        return working.slice(0, endPos) + block + working.slice(endPos);
      }
    }
  }

  if (placement === 'top') {
    const mainOpen = working.match(/<main\b[^>]*>/i);
    if (mainOpen && mainOpen.index !== undefined) {
      const insertAt = mainOpen.index + mainOpen[0].length;
      return working.slice(0, insertAt) + block + working.slice(insertAt);
    }
  }

  const mainClose = working.lastIndexOf('</main>');
  if (mainClose >= 0) {
    return working.slice(0, mainClose) + block + working.slice(mainClose);
  }

  return working;
}

/**
 * Resolve GitHub config from site settings + environment variables.
 */
async function resolveGitConfig() {
  const settings = await getSiteSettings().catch(() => ({}));
  const envRepo = process.env.GITHUB_REPO || '';
  const envBranch = process.env.GITHUB_BRANCH || '';
  const envToken = process.env.GITHUB_TOKEN || '';

  return {
    githubRepo: (settings.githubRepo || envRepo).trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, ''),
    githubBranch: (settings.githubBranch || envBranch || 'main').trim(),
    githubToken: (settings.githubToken || envToken).trim()
  };
}

/**
 * Push a single file change to GitHub Contents API (works even inside Hostinger without local git auth).
 */
async function pushFileViaGithubApi({ repo, branch, token, repoPath, contentUtf8, message }) {
  if (!repo || !token) {
    throw new Error('GitHub Repo and Personal Access Token are required for GitHub API sync.');
  }
  const encodedPath = repoPath.split('/').map(encodeURIComponent).join('/');
  const apiUrl = `https://api.github.com/repos/${repo}/contents/${encodedPath}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'dr-arasi-maran-cms',
    'X-GitHub-Api-Version': '2022-11-28'
  };

  let sha = undefined;
  const getRes = await fetch(`${apiUrl}?ref=${encodeURIComponent(branch)}`, { headers });
  if (getRes.ok) {
    const existing = await getRes.json();
    sha = existing.sha;
  } else if (getRes.status !== 404) {
    const errText = await getRes.text();
    throw new Error(`GitHub lookup failed (${getRes.status}): ${errText}`);
  }

  const putRes = await fetch(apiUrl, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      content: Buffer.from(contentUtf8, 'utf8').toString('base64'),
      branch,
      ...(sha ? { sha } : {})
    })
  });

  if (!putRes.ok) {
    const errText = await putRes.text();
    throw new Error(`GitHub commit failed (${putRes.status}): ${errText}`);
  }
  const out = await putRes.json();
  return {
    commitSha: out.commit?.sha || '',
    commitUrl: out.commit?.html_url || ''
  };
}

/**
 * Inspect local git status + GitHub API configuration for Admin UI.
 */
export async function getGitIntegrationStatus() {
  const gitCfg = await resolveGitConfig();
  const status = {
    localSourceAvailable: existsSync(resolve(CLIENT_DIR, 'index.html')),
    gitCliAvailable: false,
    branch: gitCfg.githubBranch || 'main',
    remoteUrl: '',
    lastCommit: '',
    dirtyFiles: [],
    githubApiConfigured: Boolean(gitCfg.githubRepo && gitCfg.githubToken),
    githubRepo: gitCfg.githubRepo,
    githubBranch: gitCfg.githubBranch
  };

  try {
    const { stdout: inside } = await execFileAsync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: ROOT_DIR });
    if (inside.trim() === 'true') {
      status.gitCliAvailable = true;
      const [br, rm, lg, st] = await Promise.all([
        execFileAsync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: ROOT_DIR }).catch(() => ({ stdout: '' })),
        execFileAsync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT_DIR }).catch(() => ({ stdout: '' })),
        execFileAsync('git', ['log', '-1', '--format=%h %s (%cr)'], { cwd: ROOT_DIR }).catch(() => ({ stdout: '' })),
        execFileAsync('git', ['status', '-s'], { cwd: ROOT_DIR }).catch(() => ({ stdout: '' }))
      ]);
      status.branch = br.stdout.trim() || status.branch;
      status.remoteUrl = rm.stdout.trim();
      status.lastCommit = lg.stdout.trim();
      status.dirtyFiles = st.stdout.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    }
  } catch {
    // Git CLI not installed or not inside a git worktree
  }

  return status;
}

/**
 * Apply visual code edits & custom sections to client/<page>.html, optionally rebuild dist/,
 * and commit/push changes to Git (Local Git CLI or GitHub Contents API).
 */
export async function savePageChangesToSourceAndGit(pageSlug, {
  codeEdits = [],
  customSections = [],
  rebuild = true,
  commitToGit = false,
  pushToRemote = false,
  commitMessage = ''
} = {}) {
  const pageDef = VALID_PAGES.get(pageSlug);
  if (!pageDef) {
    throw new Error(`Unknown page slug: ${pageSlug}`);
  }

  const clientFileRel = `client/${pageDef.file}`;
  const clientFilePath = resolve(ROOT_DIR, clientFileRel);
  const distFilePath = resolve(ROOT_DIR, 'dist', pageDef.file);

  const report = {
    pageSlug,
    file: clientFileRel,
    sourceUpdated: false,
    matchedEdits: 0,
    unmatchedKeys: [],
    customSectionsApplied: 0,
    rebuiltDist: false,
    gitCommitted: false,
    gitPushed: false,
    gitMethod: '',
    commitInfo: '',
    warnings: []
  };

  if (!existsSync(clientFilePath)) {
    report.warnings.push(`Source file ${clientFileRel} not found on disk. Changes saved to CMS Database.`);
    return report;
  }

  let html = await readFile(clientFilePath, 'utf8');
  const initialHtml = html;

  // 1. Apply custom sections first (so edits inside custom sections can also match cleanly)
  for (const sec of Array.isArray(customSections) ? customSections : []) {
    const before = html;
    html = upsertCustomSectionInHtml(html, sec);
    if (html !== before) report.customSectionsApplied++;
  }

  // 2. Apply element code edits
  for (const edit of Array.isArray(codeEdits) ? codeEdits : []) {
    if (!edit?.newOuterHtml) continue;
    const { html: nextHtml, matched } = replaceElementInHtml(
      html,
      edit.originalOuterHtml || '',
      edit.newOuterHtml,
      edit.sectionId || ''
    );
    if (matched) {
      html = nextHtml;
      report.matchedEdits++;
    } else if (edit.elementKey) {
      report.unmatchedKeys.push(edit.elementKey);
    }
  }

  if (report.unmatchedKeys.length > 0) {
    report.warnings.push(
      `Some dynamic elements (${report.unmatchedKeys.join(', ')}) are rendered by JavaScript at runtime; they remain saved in the CMS database and render live.`
    );
  }

  if (html !== initialHtml) {
    await writeFile(clientFilePath, html, 'utf8');
    report.sourceUpdated = true;
  }

  // 3. Rebuild Vite bundle so dist/ immediately serves the updated HTML & assets
  if (rebuild && report.sourceUpdated) {
    try {
      const viteBin = resolve(ROOT_DIR, 'node_modules/vite/bin/vite.js');
      if (existsSync(viteBin)) {
        await execFileAsync(process.execPath, [viteBin, 'build'], { cwd: ROOT_DIR, timeout: 60000 });
        report.rebuiltDist = true;
      }
    } catch (err) {
      report.warnings.push(`Vite rebuild skipped (${err.message}); patching dist HTML directly if present.`);
      if (existsSync(distFilePath)) {
        let distHtml = await readFile(distFilePath, 'utf8');
        for (const sec of Array.isArray(customSections) ? customSections : []) {
          distHtml = upsertCustomSectionInHtml(distHtml, sec);
        }
        await writeFile(distFilePath, distHtml, 'utf8');
        report.rebuiltDist = true;
      }
    }
  }

  // 4. Commit / Push to Git
  if (commitToGit && report.sourceUpdated) {
    const finalMsg =
      String(commitMessage || '').trim() ||
      `CMS update: ${pageDef.file} (${new Date().toISOString().slice(0, 16).replace('T', ' ')})`;
    const gitCfg = await resolveGitConfig();

    // Try GitHub API if configured and either no local git or push requested
    let usedGithubApi = false;
    if (gitCfg.githubRepo && gitCfg.githubToken && pushToRemote) {
      try {
        const gh = await pushFileViaGithubApi({
          repo: gitCfg.githubRepo,
          branch: gitCfg.githubBranch || 'main',
          token: gitCfg.githubToken,
          repoPath: clientFileRel,
          contentUtf8: html,
          message: finalMsg
        });
        report.gitCommitted = true;
        report.gitPushed = true;
        report.gitMethod = 'github-api';
        report.commitInfo = gh.commitSha ? `${gh.commitSha.slice(0, 7)} pushed to ${gitCfg.githubRepo}@${gitCfg.githubBranch}` : 'Pushed via GitHub API';
        usedGithubApi = true;
      } catch (err) {
        report.warnings.push(`GitHub API push failed: ${err.message}`);
      }
    }

    if (!usedGithubApi) {
      try {
        const { stdout: inside } = await execFileAsync('git', ['rev-parse', '--is-inside-work-tree'], { cwd: ROOT_DIR });
        if (inside.trim() === 'true') {
          await execFileAsync('git', ['add', clientFileRel], { cwd: ROOT_DIR });
          const { stdout: diffSt } = await execFileAsync('git', ['diff', '--cached', '--name-only'], { cwd: ROOT_DIR });
          if (diffSt.trim()) {
            await execFileAsync('git', ['commit', '-m', finalMsg], { cwd: ROOT_DIR });
            report.gitCommitted = true;
            report.gitMethod = 'git-cli';
            const { stdout: shaOut } = await execFileAsync('git', ['rev-parse', '--short', 'HEAD'], { cwd: ROOT_DIR });
            report.commitInfo = `Commit ${shaOut.trim()}: ${finalMsg}`;
            if (pushToRemote) {
              try {
                await execFileAsync('git', ['push', 'origin', gitCfg.githubBranch || 'main'], { cwd: ROOT_DIR, timeout: 30000 });
                report.gitPushed = true;
                report.commitInfo += ' (pushed to origin)';
              } catch (pushErr) {
                report.warnings.push(`Committed locally (${shaOut.trim()}), but remote push failed: ${pushErr.stderr || pushErr.message}`);
              }
            }
          } else {
            report.commitInfo = 'No staged source changes to commit.';
          }
        } else {
          report.warnings.push('No local .git repository found and GitHub Token is not configured in Site Settings.');
        }
      } catch (gitErr) {
        report.warnings.push(`Local Git commit failed: ${gitErr.stderr || gitErr.message}`);
      }
    }
  }

  return report;
}
