// Chạy test rồi gửi kết quả. Dùng: node scripts/run-and-notify.mjs smoke|regression|ping [--dry-run]
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
process.chdir(root);
if (existsSync('.env')) process.loadEnvFile('.env');

const SUITES = {
  smoke: ['--grep', '@smoke'],
  regression: ['--grep-invert', '@suspected-bug'],
};
const suite = process.argv[2];
const dryRun = process.argv.includes('--dry-run');
if (suite !== 'ping' && !SUITES[suite]) {
  console.error('Cách dùng: node scripts/run-and-notify.mjs smoke|regression|ping [--dry-run]');
  process.exit(2);
}

function runTests() {
  const reportFile = path.join(root, 'notify-report.json');
  rmSync(reportFile, { force: true }); // tránh đọc nhầm kết quả lần trước
  const cli = createRequire(import.meta.url).resolve('@playwright/test/cli');
  const run = spawnSync(
    process.execPath,
    [cli, 'test', ...SUITES[suite], '--reporter=list,html,json'],
    {
      stdio: 'inherit',
      env: {
        ...process.env,
        PLAYWRIGHT_JSON_OUTPUT_FILE: reportFile,
        PLAYWRIGHT_HTML_OPEN: 'never',
      },
    },
  );
  const report = existsSync(reportFile) ? JSON.parse(readFileSync(reportFile, 'utf8')) : null;
  rmSync(reportFile, { force: true });
  return { exitCode: run.status ?? 1, report };
}

function failedTitles(suites = []) {
  return suites.flatMap((s) => [
    ...(s.specs ?? []).filter((spec) => !spec.ok).map((spec) => spec.title),
    ...failedTitles(s.suites),
  ]);
}

function buildMessage({ exitCode, report }) {
  const s = report?.stats;
  if (!s || s.expected + s.unexpected + s.flaky === 0) {
    return `⚠️ Toolshop ${suite}: KHÔNG CHẠY ĐƯỢC TEST (exit code ${exitCode})`;
  }
  const failed = failedTitles(report.suites);
  const lines = [
    `${exitCode === 0 ? '✅' : '❌'} Toolshop ${suite}: ${exitCode === 0 ? 'PASS' : 'FAIL'}`,
    `Pass ${s.expected} | Fail ${s.unexpected} | Flaky ${s.flaky} | Skip ${s.skipped} | ${Math.round(s.duration / 1000)} giây`,
    ...failed.slice(0, 10).map((title) => `• ${title.slice(0, 200)}`),
  ];
  if (failed.length > 10) lines.push(`… và ${failed.length - 10} case khác`);
  if (process.env.REPORT_URL) lines.push(`Báo cáo: ${process.env.REPORT_URL}`);
  return lines.join('\n');
}

function channels(text) {
  const { SLACK_WEBHOOK_URL, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TEAMS_WEBHOOK_URL } = process.env;
  const list = [];
  if (SLACK_WEBHOOK_URL) {
    const safe = text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    list.push(['Slack', SLACK_WEBHOOK_URL, { text: safe }]);
  }
  if (TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID) {
    list.push(['Telegram', `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
      { chat_id: TELEGRAM_CHAT_ID, text }]);
  }
  if (TEAMS_WEBHOOK_URL) {
    list.push(['Teams', TEAMS_WEBHOOK_URL, {
      type: 'message',
      attachments: [{
        contentType: 'application/vnd.microsoft.card.adaptive',
        contentUrl: null,
        content: {
          $schema: 'http://adaptivecards.io/schemas/adaptive-card.json',
          type: 'AdaptiveCard',
          version: '1.2',
          body: text.split('\n').map((line) => ({ type: 'TextBlock', text: line, wrap: true })),
        },
      }],
    }]);
  }
  return list;
}

async function send([name, url, body]) {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    console.log(`${name}: ${res.ok ? 'đã gửi' : `LỖI HTTP ${res.status}`}`);
    return res.ok;
  } catch (error) {
    console.log(`${name}: LỖI ${error.name}`); // không in URL vì có chứa token
    return false;
  }
}

const result = suite === 'ping' ? { exitCode: 0 } : runTests();
const text = suite === 'ping' ? '🔔 Toolshop: tin nhắn thử' : buildMessage(result);
console.log(`\n${text}\n`);

let sent = true;
if (!dryRun) {
  const targets = channels(text);
  if (targets.length === 0) console.log('Chưa cấu hình kênh nào trong .env');
  sent = targets.length > 0 && (await Promise.all(targets.map(send))).every(Boolean);
}
process.exitCode = result.exitCode || (sent ? 0 : 3); // 3 = test pass nhưng gửi tin lỗi
