import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {listProjects, readProject, metadata, validateProject, assetPath, root, missingAssets} from '../scripts/project.mjs';

test('every shipped manifest validates and has a nonempty timeline', () => {
  const projects = listProjects(); assert.ok(projects.length >= 9);
  for (const p of projects) {assert.equal(validateProject(p), p); assert.ok(metadata(p).frames > 0);}
});
test('projects reject traversal, unknown modes and wrong collection formats', () => {
  assert.throws(() => readProject('../software-launch'));
  const p = structuredClone(readProject('software-launch')); p.mode = 'unknown'; assert.throws(() => validateProject(p));
  const m = readProject('modern-builder-sketch'); m.format = 'wide'; assert.throws(() => validateProject(m));
  for (const p of ['../secret', 'takes/demo/../secret.mp4', 'https://host/video.mp4', '/tmp/a.mp4']) assert.equal(assetPath(p), false);
});
test('captions reject invalid timing and recording paths', () => {
  const p = readProject('recording-starter');
  p.recording.captions = [{text: 'hello', startMs: 2000, endMs: 1000}]; assert.throws(() => validateProject(p));
  p.recording.captions = [{text: 'hello', startMs: 0, endMs: 16000}]; assert.throws(() => validateProject(p));
  p.recording.captions = []; p.recording.src = 'takes/demo/../../secret.mp4'; assert.throws(() => validateProject(p));
});
test('a configured missing recording is reported before rendering', () => {
  assert.deepEqual(missingAssets(readProject('recording-starter')), ['takes/your-recording/source.mp4']);
});
test('project reads are isolated and durations follow scene edits', () => {
  const p = readProject('educational-explainer'), original = metadata(p).frames;
  p.scenes[0].seconds += 2; assert.equal(metadata(p).frames, original + 60);
  assert.equal(metadata(readProject(p.id)).frames, original);
});
test('missing identity is rejected', () => {
  const p = readProject('software-launch'); delete p.id; assert.throws(() => validateProject(p));
});
test('create makes a separate editable project without altering the source', () => {
  const slug = 'create-test-' + process.pid, folder = path.join(root, 'projects', slug);
  const before = JSON.stringify(readProject('software-launch'));
  try {
    const result = spawnSync(process.execPath, [path.join(root, 'scripts/studio.mjs'), 'create', slug, '--from', 'software-launch'], {encoding: 'utf8'});
    assert.equal(result.status, 0, result.stderr);
    const copy = readProject(slug); assert.equal(copy.id, slug); assert.equal(copy.example, false);
    assert.equal(JSON.stringify(readProject('software-launch')), before);
    assert.ok(fs.existsSync(path.join(folder, 'BRIEF.md')));
  } finally {fs.rmSync(folder, {recursive: true, force: true});}
});
test('create refuses to overwrite an existing example', () => {
  const file = path.join(root, 'projects/software-launch/project.json'), before = fs.readFileSync(file, 'utf8');
  const result = spawnSync(process.execPath, [path.join(root, 'scripts/studio.mjs'), 'create', 'software-launch'], {encoding: 'utf8'});
  assert.equal(result.status, 1); assert.match(result.stderr, /already exists/);
  assert.equal(fs.readFileSync(file, 'utf8'), before);
});
test('folder and manifest identities must match', () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'creator-studio-test-'));
  try {fs.mkdirSync(path.join(temp, 'projects/other'), {recursive: true}); fs.writeFileSync(path.join(temp, 'projects/other/project.json'), JSON.stringify(readProject('software-launch'))); assert.throws(() => readProject('other', temp), /must match/);}
  finally {fs.rmSync(temp, {recursive: true, force: true});}
});
