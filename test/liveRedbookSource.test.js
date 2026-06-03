import test from "node:test";
import assert from "node:assert/strict";
import { extractNotesFromHtml } from "../src/scraper/sources/liveRedbookSource.js";

test("extractNotesFromHtml keeps xsec token in note links", () => {
  const html = `
    <script>
      {"items":[{"id":"abc123","xsec_token":"token456","note_card":{"display_title":"星穹铁道真实笔记","interact_info":{"liked_count":"1.2万","collected_count":"345","comment_count":"67"}}}]}
    </script>
  `;

  const notes = extractNotesFromHtml(html, "崩坏星穹铁道");

  assert.equal(notes.length, 1);
  assert.equal(notes[0].title, "星穹铁道真实笔记");
  assert.equal(notes[0].likes, 12000);
  assert.equal(notes[0].link, "https://www.xiaohongshu.com/explore/abc123?xsec_token=token456&xsec_source=pc_search");
});

test("extractNotesFromHtml falls back to visible explore anchors", () => {
  const html = `
    <a href="/explore/real789?xsec_token=token789&amp;xsec_source=pc_search">
      <span>崩铁攻略真实链接</span>
    </a>
  `;

  const notes = extractNotesFromHtml(html, "崩坏星穹铁道");

  assert.equal(notes.length, 1);
  assert.equal(notes[0].id, "real789");
  assert.equal(notes[0].title, "崩铁攻略真实链接");
  assert.equal(notes[0].link, "https://www.xiaohongshu.com/explore/real789?xsec_token=token789&xsec_source=pc_search");
});
