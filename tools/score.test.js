const assert=require('node:assert');
const {knScore}=require('../score.js');

assert.strictEqual(knScore({lvl:1,err:0,hints:0,time:0}),150);
assert.strictEqual(knScore({lvl:3,err:0,hints:0,time:300}),300);

assert.strictEqual(knScore({lvl:1,err:1,hints:0,time:300}),85);
assert.strictEqual(knScore({lvl:1,err:0,hints:1,time:300}),80);
assert.strictEqual(knScore({lvl:2,err:2,hints:1,time:0}),200);

assert.strictEqual(knScore({lvl:2,err:20,hints:0,time:0}),40);
assert.strictEqual(knScore({lvl:1,err:10,hints:5,time:300}),20);
assert.strictEqual(knScore({lvl:3,err:20,hints:5,time:300}),60);

assert.strictEqual(knScore({lvl:1,err:0,hints:0,time:5}),150);
assert.strictEqual(knScore({lvl:1,err:0,hints:0,time:6}),149);
assert.strictEqual(knScore({lvl:1,err:0,hints:0,time:299}),101);
assert.strictEqual(knScore({lvl:1,err:0,hints:0,time:300}),100);
assert.strictEqual(knScore({lvl:1,err:0,hints:0,time:3000}),100);

assert.strictEqual(knScore({lvl:0,err:0,hints:0,time:300}),100);
assert.strictEqual(knScore({lvl:-2,err:0,hints:0,time:300}),100);
assert.strictEqual(knScore({lvl:5,err:0,hints:0,time:300}),300);
assert.strictEqual(knScore({lvl:0,err:20,hints:0,time:300}),20);
assert.strictEqual(knScore({lvl:5,err:30,hints:0,time:300}),60);

assert.strictEqual(knScore({}),150);
assert.strictEqual(knScore(),150);
assert.strictEqual(knScore(null),150);
assert.strictEqual(knScore({lvl:2}),250);
assert.strictEqual(knScore({lvl:'x',err:NaN,hints:Infinity,time:null}),150);
assert.strictEqual(knScore({lvl:1,err:-3,hints:-1,time:-10}),150);

console.log('score tests ok');
