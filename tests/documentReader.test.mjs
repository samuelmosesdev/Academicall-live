import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentReaderPath, readableDocument } from '../src/lib/documentReader.js';
test('Programme uses a same-app encoded document route', () => {
  assert.equal(documentReaderPath({id:'course/doc',fileName:'lecture.pdf',fileUrl:'https://example.invalid/file'}),'/reading-hub/doc/course%2Fdoc');
});
test('extensionless title falls back to URL extension and ignores query/fragment', () => {
  assert.equal(readableDocument({ fileName:'Lecture one',fileUrl:'https://example.invalid/file.PDF?signature=test#page=1' }).ext,'pdf');
});
test('external fallback preserves parameters safely', () => {
  const path=documentReaderPath({title:'A & B',fileUrl:'https://example.invalid/a.docx?x=1&y=2'});
  const u=new URL(path,'https://academicall.site'); assert.equal(u.pathname,'/reading-hub/doc/external'); assert.equal(u.searchParams.get('title'),'A & B'); assert.equal(u.searchParams.get('url'),'https://example.invalid/a.docx?x=1&y=2');
});
test('unsafe, missing, unsupported or malformed documents cannot open', () => {
  for (const fileUrl of [undefined,'','not a URL','javascript:alert(1)','data:text/html,test','file:///tmp/a.pdf','https://user:pass@example.invalid/a.pdf','https://example.invalid/archive.zip']) {
    assert.ok(readableDocument({fileUrl}).error); assert.equal(documentReaderPath({id:'doc',fileUrl}),null);
  }
});
test('supported images and office documents retain their file type',()=>{
  for(const ext of ['pdf','docx','pptx','xlsx','png','jpg','txt']) assert.equal(readableDocument({fileUrl:'https://example.invalid/a.'+ext}).ext,ext);
});
