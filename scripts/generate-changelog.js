#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT_DIR = path.resolve(__dirname, '..');
const CHANGELOG_MD_PATH = path.join(ROOT_DIR, 'CHANGELOG.md');

/**
 * Obtiene la versión objetivo desde argumentos de línea de comandos o package.json.
 */
function resolveTargetVersion() {
  const arg = process.argv[2];

  if (arg && /^\d+\.\d+\.\d+/.test(arg.replace(/^v/, ''))) {
    return arg.replace(/^v/, '');
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));

  return pkg.version;
}

/**
 * Obtiene el tag previo más reciente filtrando estrictamente tags semver (ej: v0.1.7).
 */
function getPreviousTag(targetVersion) {
  try {
    const tags = execSync('git tag --sort=-creatordate', { encoding: 'utf8' })
      .trim()
      .split('\n')
      .map((t) => t.trim())
      .filter((t) => /^v?\d+\.\d+\.\d+/.test(t));

    const cleanTarget = `v${targetVersion.replace(/^v/, '')}`;

    const previous = tags.find(
      (t) => t !== cleanTarget && t !== targetVersion && t !== `v${targetVersion}`,
    );

    return previous || null;
  } catch {
    return null;
  }
}

/**
 * Obtiene los commits en el rango del release.
 */
function getCommits(prevTag) {
  try {
    let gitCmd = '';

    if (prevTag) {
      gitCmd = `git log "${prevTag}..HEAD" --no-merges --pretty=format:"%H|%s|%b<END_COMMIT>"`;
    } else {
      gitCmd = `git log -n 35 --no-merges --pretty=format:"%H|%s|%b<END_COMMIT>"`;
    }

    const output = execSync(gitCmd, { encoding: 'utf8' });

    if (!output.trim() && prevTag) {
      return getCommits(null);
    }

    const rawCommits = output.split('<END_COMMIT>');
    const commits = [];

    for (const raw of rawCommits) {
      const parts = raw.trim().split('|');

      if (parts.length >= 2) {
        const hash = parts[0].trim().slice(0, 7);
        const subject = parts[1].trim();
        const body = parts.slice(2).join('|').trim();

        if (subject) {
          commits.push({ hash, subject, body });
        }
      }
    }

    return commits;
  } catch (err) {
    console.warn('⚠️ No se pudieron obtener commits de Git:', err.message);
    return [];
  }
}

/**
 * Clasifica un commit convencional.
 */
function parseCommit(commit) {
  const { hash, subject, body } = commit;

  // Filtrar releases, bumps y mensajes menores de test/wip
  if (/^(chore\(release\)|release:|bump |wip|temp|test:)/i.test(subject)) {
    return null;
  }

  const match = subject.match(/^([a-z]+)(\(([^)]+)\))?:\s*(.+)$/i);
  if (!match) {
    // Si no sigue conventional commits exacto, categorizarlo como ajuste general
    return {
      hash,
      category: 'other',
      scope: null,
      message: subject,
      body,
    };
  }

  const [, rawType, , scope, message] = match;
  const typeLower = rawType.toLowerCase();

  let category = 'improvement';
  if (typeLower === 'feat') {
    category = 'feature';
  } else if (typeLower === 'fix') {
    category = 'fix';
  } else if (['refactor', 'perf', 'improve', 'improvement'].includes(typeLower)) {
    category = 'improvement';
  } else {
    category = 'other';
  }

  return {
    hash,
    category,
    scope: scope ? scope.trim() : null,
    message: message.trim(),
    body,
  };
}

/**
 * Formatea un elemento para Markdown.
 */
function formatItem(item) {
  const scopePrefix = item.scope ? `**${item.scope}**: ` : '';
  const hashSuffix = item.hash ? ` (\`${item.hash}\`)` : '';
  return `- ${scopePrefix}${item.message}${hashSuffix}`;
}

/**
 * Genera el bloque Markdown para una versión específica.
 */
function buildVersionMarkdown(version, date, parsedCommits) {
  const features = parsedCommits.filter((c) => c.category === 'feature');
  const improvements = parsedCommits.filter((c) => c.category === 'improvement');
  const fixes = parsedCommits.filter((c) => c.category === 'fix');
  const others = parsedCommits.filter((c) => c.category === 'other');

  let md = `## [${version}] - ${date}\n\n`;

  if (features.length > 0) {
    md += `### 🚀 Features\n\n`;
    md += features.map(formatItem).join('\n') + '\n\n';
  }

  if (improvements.length > 0) {
    md += `### ⚡ Improvements & Refactoring\n\n`;
    md += improvements.map(formatItem).join('\n') + '\n\n';
  }

  if (fixes.length > 0) {
    md += `### 🐛 Bug Fixes\n\n`;
    md += fixes.map(formatItem).join('\n') + '\n\n';
  }

  if (others.length > 0 && features.length === 0 && improvements.length === 0) {
    md += `### 🔧 Changes\n\n`;
    md += others.map(formatItem).join('\n') + '\n\n';
  }

  if (
    features.length === 0 &&
    improvements.length === 0 &&
    fixes.length === 0 &&
    others.length === 0
  ) {
    md += `- Actualizaciones generales de estabilidad y mantenimiento.\n\n`;
  }

  return md.trim() + '\n\n';
}

/**
 * Inserta o reemplaza la sección de la versión en CHANGELOG.md.
 */
function writeToChangelogMd(version, versionBlock) {
  const header = `# Changelog\n\nTodos los cambios y notas de cada release se compilan en este archivo.\nLos desarrolladores pueden utilizar este registro para sintetizar y traducir las novedades para la aplicación en los archivos JSON de changelog.\n\n`;

  let currentContent = '';
  if (fs.existsSync(CHANGELOG_MD_PATH)) {
    currentContent = fs.readFileSync(CHANGELOG_MD_PATH, 'utf8');
  }

  if (!currentContent.trim()) {
    const fullContent = `${header}${versionBlock}`;
    fs.writeFileSync(CHANGELOG_MD_PATH, fullContent);
    return;
  }

  // Si ya existe una sección para esta versión, reemplazarla
  const versionRegex = new RegExp(`## \\[${version}\\][\\s\\S]*?(?=(## \\[|$))`, 'g');

  if (versionRegex.test(currentContent)) {
    const updated = currentContent.replace(versionRegex, versionBlock);
    fs.writeFileSync(CHANGELOG_MD_PATH, updated);
  } else {
    // Insertar después del encabezado
    const firstSectionIdx = currentContent.indexOf('## [');
    if (firstSectionIdx !== -1) {
      const top = currentContent.slice(0, firstSectionIdx);
      const bottom = currentContent.slice(firstSectionIdx);
      fs.writeFileSync(CHANGELOG_MD_PATH, `${top}${versionBlock}${bottom}`);
    } else {
      fs.writeFileSync(CHANGELOG_MD_PATH, `${currentContent.trim()}\n\n${versionBlock}`);
    }
  }
}

/**
 * Función principal
 */
function main() {
  const targetVersion = resolveTargetVersion();
  const todayDate = new Date().toISOString().split('T')[0];

  console.log(`\n📦 Compilando cambios para CHANGELOG.md (versión: v${targetVersion})...`);

  const prevTag = getPreviousTag(targetVersion);
  console.log(
    `🔍 Tag de referencia anterior: ${prevTag || '(ninguno, analizando últimos commits)'}`,
  );

  const rawCommits = getCommits(prevTag);
  const parsedCommits = rawCommits.map(parseCommit).filter(Boolean);

  console.log(`📝 Commits relevantes encontrados: ${parsedCommits.length}`);

  const versionBlock = buildVersionMarkdown(targetVersion, todayDate, parsedCommits);
  writeToChangelogMd(targetVersion, versionBlock);

  console.log(
    `✅ Archivo CHANGELOG.md generado/actualizado con éxito para la versión v${targetVersion}.`,
  );
  console.log(
    `💡 Nota: El desarrollador puede revisar CHANGELOG.md para cargar y traducir manualmente las novedades en los JSON de la app cuando lo considere conveniente.\n`,
  );
}

main();
