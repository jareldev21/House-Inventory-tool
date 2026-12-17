// Run ONLY through the local Firestore emulator; never connects to production.
// firebase emulators:exec --only firestore --project demo-homehub "node tests/firestore-rules.cjs"
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const host = process.env.FIRESTORE_EMULATOR_HOST;
if (!host || !/^(127\.0\.0\.1|localhost):\d+$/.test(host)) {
    throw new Error('Start the local Firestore emulator with emulators:exec first.');
}
const project = 'demo-homehub';
const base = 'http://' + host + '/v1/projects/' + project + '/databases/(default)/documents/';
const owner = 'owner-' + randomUUID();
const outsider = 'outsider-' + randomUUID();
const id = randomUUID().replaceAll('-', '');
function token(uid) {
    const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
    return encode({alg:'none',typ:'JWT'}) + '.' + encode({
        sub:uid,user_id:uid,aud:project,iss:'https://securetoken.google.com/' + project,
        iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600,
        firebase:{sign_in_provider:'custom',identities:{}}
    }) + '.';
}
function field(value) {
    if (Array.isArray(value)) return {arrayValue:{values:value.map(field)}};
    if (value && typeof value === 'object') return {mapValue:{fields:fields(value)}};
    return {stringValue:value};
}
function fields(data) { return Object.fromEntries(Object.entries(data).map(([key,value])=>[key,field(value)])); }
let checks = 0;
async function check(method, path, uid, data, allowed) {
    const response = await fetch(base + path, {
        method,
        headers:{'Content-Type':'application/json',...(uid ? {Authorization:'Bearer ' + token(uid)} : {})},
        ...(data ? {body:JSON.stringify({fields:fields(data)})} : {})
    });
    const body = await response.text();
    assert.equal(allowed ? response.ok : response.status === 403,true,method + ' ' + path + ': ' + response.status + ' ' + body);
    checks++;
}
(async () => {
    const personal = {categories:[{name:'Kitchen',items:[]}],groceryItems:[]};
    const legacy = {ownerId:owner,members:[owner,outsider],categories:[]};
    await check('PATCH','users/' + owner,owner,personal,true);
    await check('GET','users/' + owner,owner,null,true);
    await check('PATCH','users/' + owner,owner,{...personal,groceryItems:[{name:'Rice'}]},true);
    await check('GET','users/' + owner,null,null,false);
    await check('PATCH','users/' + owner,null,personal,false);
    await check('GET','users/' + owner,outsider,null,false);
    await check('PATCH','users/' + owner,outsider,personal,false);
    await check('DELETE','users/' + owner,outsider,null,false);
    await check('PATCH','users/' + outsider,outsider,personal,true);
    await check('GET','users/' + outsider,outsider,null,true);
    await check('GET','users/' + outsider,owner,null,false);
    await check('GET','users',owner,null,false);
    // Seed a legacy shared record using the emulator's admin token so reads
    // are tested against an existing document rather than a missing one.
    const seeded = await fetch(base + 'inventories/' + id, {
        method:'PATCH',
        headers:{'Content-Type':'application/json',Authorization:'Bearer owner'},
        body:JSON.stringify({fields:fields(legacy)})
    });
    assert.ok(seeded.ok, 'Could not seed legacy record: ' + await seeded.text());
    for (const uid of [owner,outsider,null]) {
        await check('GET','inventories/' + id,uid,null,false);
        await check('PATCH','inventories/' + id,uid,legacy,false);
        await check('DELETE','inventories/' + id,uid,null,false);
        await check('GET','inventories',uid,null,false);
    }
    await check('PATCH','inventories/' + randomUUID().replaceAll('-', ''),owner,legacy,false);
    console.log('PASS: ' + checks + ' Firestore Rules checks.');
})().catch(error=>{console.error(error);process.exitCode=1;});
