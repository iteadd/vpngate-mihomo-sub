import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { sourceLabel, resolveLocale, subscriptionURL, translate } from '../public/i18n.mjs';

test('来源标签兼容两种 IPPure 快照与 hostname 回退，缺失来源不误标', () => {
  assert.equal(sourceLabel('ippure'), 'ippure');
  assert.equal(sourceLabel('ippure-openvpn-egress'), 'ippure');
  assert.equal(sourceLabel('homeguardian-hostname-fallback'), 'hostname');
  for (const source of [undefined, null, '', 'network-unreachable', 'openvpn-probe-failed', 'future-source']) {
    assert.equal(sourceLabel(source), 'unknown');
  }
});

test('语言优先级为 URL、已保存偏好、简体中文，忽略无效语言', () => {
  assert.equal(resolveLocale('en', 'ja'), 'en');
  assert.equal(resolveLocale('zh-CN', 'en'), 'zh-CN');
  assert.equal(resolveLocale(null, 'en'), 'en');
  assert.equal(resolveLocale('invalid', 'ja'), 'ja');
  assert.equal(resolveLocale(undefined, 'invalid'), 'zh-CN');
  assert.equal(resolveLocale(null, null), 'zh-CN');
});

test('订阅地址继承网页 UUID，未加锁时保持原始地址', () => {
  assert.equal(
    subscriptionURL('https://worker.example/?uuid=abc-123'),
    'https://worker.example/subscription.yaml?uuid=abc-123',
  );
  assert.equal(subscriptionURL('https://worker.example/'), 'https://worker.example/subscription.yaml');
});
test('所有现有语言都提供来源表头、标签和区分推断与确认的说明', () => {
  for (const locale of ['en', 'zh-CN', 'es', 'hi', 'ar', 'ja', 'ko']) {
    for (const key of ['source', 'ippureSource', 'hostnameSource', 'ippureSourceHint', 'hostnameSourceHint']) {
      assert.ok(translate(locale, key).length > 0);
    }
    assert.equal(translate(locale, 'ippureSource'), 'IPPure');
    assert.equal(translate(locale, 'hostnameSource'), 'hostname');
  }
  assert.match(translate('zh-CN', 'hostnameSourceHint'), /未经 IPPure 确认/);
});

test('静态页面首屏为简体中文且来源列紧随主机列', async () => {
  const html = await readFile(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.match(html, /<html lang="zh-CN">/);
  assert.match(html, /<title>VPN Gate · 节点浏览器<\/title>/);
  assert.match(html, /value="zh-CN"[^>]*selected/);
  assert.match(html, /data-i18n="host">主机 \/ IP<\/th><th class="source" data-i18n="source">来源<\/th>/);
  for (const [, key, text] of html.matchAll(/data-i18n="([^"]+)">([^<]+)</g)) {
    assert.equal(text, translate('zh-CN', key), `静态文案应与中文翻译一致：${key}`);
  }
});
