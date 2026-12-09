const REQUIRED_KEYS = ['Tổng số việc', 'Đã xong', 'Quá hạn'];

function stripBom(text) {
  if (typeof text !== 'string') {
    return '';
  }
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function parseNonNegativeInteger(rawValue) {
  const trimmed = rawValue.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return null;
  }
  return parsed;
}

function readReport(text) {
  const errors = [];
  if (typeof text !== 'string') {
    for (const key of REQUIRED_KEYS) {
      errors.push(`Thiếu dòng "${key}"`);
    }
    return { ok: false, values: {}, errors };
  }

  const normalized = stripBom(text);
  const lines = normalized.split(/\r?\n/);
  const seenCounts = {};
  const values = {};

  for (const key of REQUIRED_KEYS) {
    seenCounts[key] = 0;
  }

  for (const line of lines) {
    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) {
      continue;
    }

    const key = line.slice(0, colonIndex).trim();
    if (!Object.prototype.hasOwnProperty.call(seenCounts, key)) {
      continue;
    }

    seenCounts[key] += 1;
    if (seenCounts[key] === 2) {
      errors.push(`Dòng "${key}" xuất hiện nhiều hơn một lần`);
      continue;
    }
    if (seenCounts[key] > 2) {
      continue;
    }

    const rawValue = line.slice(colonIndex + 1);
    const parsedValue = parseNonNegativeInteger(rawValue);
    if (parsedValue === null) {
      errors.push(
        `Dòng "${key}" có giá trị không phải số nguyên không âm: "${rawValue.trim()}"`
      );
      continue;
    }

    values[key] = parsedValue;
  }

  for (const key of REQUIRED_KEYS) {
    if (seenCounts[key] === 0) {
      errors.push(`Thiếu dòng "${key}"`);
    }
  }

  const ok = errors.length === 0;
  return {
    ok,
    values: ok ? values : {},
    errors,
  };
}

function runCli() {
  let input = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => {
    input += chunk;
  });
  process.stdin.on('end', () => {
    const result = readReport(input);
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = result.ok ? 0 : 1;
  });
}

if (require.main === module) {
  runCli();
}

module.exports = { readReport };
