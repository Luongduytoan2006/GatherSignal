import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createServer as createTcpServer} from 'node:net'
import {createRequire} from 'node:module'
import {generateKeyPairSync, randomUUID, sign} from 'node:crypto'
import {existsSync} from 'node:fs'
import {mkdir} from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
import {chromium} from 'playwright-core'
import {createServer} from 'vite'

const root=fileURLToPath(new URL('../../',import.meta.url))
const backend=path.join(root,'backend')
const backendRequire=createRequire(path.join(backend,'package.json'))
async function freePort() {
  const socket=createTcpServer()
  await new Promise(resolve=>socket.listen(0,'127.0.0.1',resolve))
  const port=socket.address().port
  await new Promise(resolve=>socket.close(resolve))
  return port
}

async function startBrowser(t,demoLogin) {
  const apiPort=await freePort()
  const frontendPort=await freePort()
  const apiUrl='http://127.0.0.1:'+apiPort
  const frontendUrl='http://127.0.0.1:'+frontendPort
  const apiProc=spawn(process.execPath,['dist/main.js'],{cwd:backend,windowsHide:true,stdio:'ignore',
    env:{...process.env,NODE_ENV:'test',PORT:String(apiPort),GS_DB_PATH:':memory:',GS_DEMO_LOGIN:demoLogin,
      GS_FRONTEND_PORT:String(frontendPort),GS_AI_BASE_URL:'',GS_AI_MODEL:'',GS_BUILDER_EMAIL:'builder@example.test',
      GS_MEMBER_EMAIL:'linh@example.test',GS_FRIEND_EMAIL:'friend@example.test',GS_HOST_EMAIL:'host@example.test',GS_ADMIN_EMAIL:'admin@example.test'}})
  t.after(()=>apiProc.kill())
  let ready=false
  for(let i=0;i<100&&!ready;i++){
    if(apiProc.exitCode!==null)throw Error('Test API failed to start. Build the backend before running this browser test.')
    ready=await fetch(apiUrl+'/api/health').then(r=>r.ok).catch(()=>false)
    if(!ready)await delay(70)
  }
  assert.ok(ready,'test API started')
  const vite=await createServer({root:path.join(root,'frontend'),server:{port:frontendPort,proxy:{'/api':{target:apiUrl}}},logLevel:'error',define:{'import.meta.env.VITE_LUMA_EVENT_URL':JSON.stringify('https://lu.ma/test-gathersignal')}})
  await vite.listen()
  t.after(()=>vite.close())

  const executablePath=[process.env.CHROME_PATH,chromium.executablePath(),'C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>p&&existsSync(p))
  assert.ok(executablePath,'Install Chrome or set CHROME_PATH to a local Chromium executable.')
  const browser=await chromium.launch({executablePath,headless:true})
  t.after(()=>browser.close())
  return {browser,frontendUrl}
}

test('calendar, Luma snapshots, profile, wallet proof and Club B cancellation use isolated real API', {timeout:120000}, async t=>{
  const {browser,frontendUrl}=await startBrowser(t,'on')
  const page=await browser.newPage({viewport:{width:1440,height:960},colorScheme:'light',locale:'vi-VN'})
  page.setDefaultTimeout(6000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  const dir=process.env.GS_QA_OUTPUT
  const shot=async(name)=>{if(dir){await mkdir(dir,{recursive:true});await page.screenshot({path:path.join(dir,name+'.png')})}}
  await page.goto(frontendUrl)
  await page.getByRole('button',{name:'Xem Solana Build Day',exact:true}).waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await shot('calendar-desktop-light')
  assert.equal(await page.locator('.row-numbers b').allTextContents().then(x=>x.join(',')),'0,0')
  const close=()=>page.getByRole('button',{name:'Đóng',exact:true}).click()
  const persona=async(name)=>{
    await page.locator('.identity').click()
    await page.getByRole('dialog').getByRole('button',{name}).click()
    await page.locator('dialog').waitFor({state:'hidden'})
  }
  const profile=async()=>{
    await page.getByRole('navigation').getByRole('button',{name:'Thành viên'}).click()
    await page.locator('.person-card').filter({hasText:/^AAn/}).click()
    await page.getByRole('heading',{name:'An',exact:true}).waitFor()
  }
  const calendar=()=>page.getByRole('navigation').getByRole('button',{name:'Khám phá'}).click()
  const openA=()=>page.getByRole('button',{name:'Xem Solana Build Day',exact:true}).click()
  const openB=()=>page.locator('.event-row').filter({hasText:'Solana Workshop'}).click()
  const heat=async n=>{assert.equal(await page.locator('.metrics strong').first().textContent(),n)}
  const importSample=async(kind,score)=>{
    await page.getByLabel('Bản mẫu').selectOption(kind)
    await page.getByRole('button',{name:'Xem trước CSV',exact:true}).click()
    await page.getByRole('heading',{name:'Bản xem trước · '+score+' điểm hot sau khi nhập'}).waitFor()
    await page.getByRole('button',{name:'Xác nhận nhập CSV'}).click()
    await page.getByText('Đã cập nhật danh sách khách.',{exact:true}).waitFor()
    await heat(score)
  }
  await openA()
  assert.equal(await page.getByRole('link',{name:'Mở trang Luma'}).getAttribute('href'),'https://lu.ma/test-gathersignal')
  assert.equal(await page.getByRole('heading',{name:'Nhập khách từ Luma'}).count(),0)
  await close()
  await persona(/Host CLB A/)
  await openA()
  await importSample('initial','2')
  await close()
  await persona(/Admin GatherSignal/)
  await profile()
  assert.equal(await page.locator('.proof-status').textContent(),'Chưa có chứng nhận')
  assert.equal(await page.getByRole('link',{name:'Xem trên Solana Explorer'}).count(),0)
  const reason='Các cộng đồng độc lập xác nhận đóng góp Solana của An.'
  await page.getByLabel('Căn cứ xét duyệt công khai').fill(reason)
  await page.getByRole('button',{name:'Duyệt mốc demo 55'}).click()
  await page.locator('.proof-status').filter({hasText:'Mốc demo do admin duyệt'}).waitFor()
  assert.ok((await page.locator('.proof-card').innerText()).includes(reason))
  assert.equal(await page.locator('.score-box strong').textContent(),'55')
  assert.equal(await page.locator('.proof-status').textContent(),'Mốc demo do admin duyệt')
  assert.equal(await page.getByRole('link',{name:'Xem trên Solana Explorer'}).count(),0)
  await close()
  await persona(/Host CLB A/)
  await calendar()
  await openA()
  await importSample('builder','57')
  await importSample('checkin','57')
  await importSample('checkin','57')
  await close()
  await persona(/An Builder/)
  await profile()
  assert.equal(await page.locator('.score-box strong').textContent(),'55,1')
  if(dir){
    const originalSize=page.viewportSize()
    await page.setViewportSize({width:390,height:844})
    await page.locator('.score-box').scrollIntoViewIfNeeded()
    await shot('profile-mobile-demo')
    await page.setViewportSize(originalSize)
  }
  await page.getByText(/trình duyệt có ví Solana/).waitFor()
  await close()

  // The browser fixture exposes Phantom's signing surface with a fresh ephemeral Ed25519 key.
  const pair=generateKeyPairSync('ed25519')
  const address=backendRequire('bs58').default.encode(pair.publicKey.export({type:'spki',format:'der'}).subarray(-32))
  await page.exposeFunction('signTestChallenge',text=>Array.from(sign(null,Buffer.from(text),pair.privateKey)))
  await page.evaluate(address=>{
    window.phantom={solana:{connect:async()=>({publicKey:{toString:()=>address}}),
      signMessage:async bytes=>({signature:Uint8Array.from(await window.signTestChallenge(new TextDecoder().decode(bytes)))})}}
  },address)
  await profile()
  await page.getByRole('button',{name:'Kết nối và ký bằng ví'}).click()
  await page.getByText('Đã xác minh quyền sở hữu ví',{exact:true}).waitFor()
  assert.equal(await page.locator('.wallet-address').textContent(),address)
  if(dir){
    const originalSize=page.viewportSize()
    await page.setViewportSize({width:390,height:844})
    await page.locator('.wallet-address').scrollIntoViewIfNeeded()
    await shot('wallet-signed-mobile')
    await page.setViewportSize(originalSize)
  }
  await close()
  await calendar()
  await openB()
  await page.getByRole('button',{name:'Xác nhận đăng ký'}).click()
  await page.getByRole('button',{name:'Hủy đăng ký'}).waitFor()
  await heat('55,1')
  await page.getByRole('button',{name:'Hủy đăng ký'}).click()
  await page.getByRole('button',{name:'Xác nhận hủy'}).click()
  await page.getByRole('button',{name:'Xác nhận đăng ký'}).waitFor()
  await heat('0')
  await close()
  await page.locator('.search-promo').click()
  await page.getByRole('button',{name:'Workshop Solana cho người mới ở Đà Nẵng'}).click()
  await page.locator('.results .choice').first().click()
  await page.getByRole('heading',{name:'Solana Workshop'}).waitFor()
  await page.getByRole('button',{name:'Quay lại'}).click()
  assert.equal(await page.locator('.results .choice').first().textContent().then(x=>x.includes('Solana Workshop')),true)
  assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-return')),'event-b')
  await close()
  await page.setViewportSize({width:360,height:800})
  await page.emulateMedia({colorScheme:'dark'})
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark')
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))
  await shot('calendar-mobile-dark')
  const theme=page.getByRole('button',{name:'Giao diện',exact:true})
  const choices=page.getByRole('group',{name:'Chế độ giao diện'})
  const option=(name)=>choices.getByRole('button',{name,exact:true})
  const choose=(name)=>option(name).click()
  await theme.click()
  assert.equal(await option('Theo thiết bị').getAttribute('aria-pressed'),'true')
  await page.keyboard.press('Tab')
  assert.equal(await option('Theo thiết bị').evaluate(el=>el===document.activeElement),true)
  await page.keyboard.press('Escape')
  assert.equal(await theme.getAttribute('aria-expanded'),'false')
  assert.equal(await theme.evaluate(el=>el===document.activeElement),true)
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='light')
  assert.equal(await choices.isVisible(),false)
  assert.equal(await theme.evaluate(el=>el===document.activeElement),true)
  await page.reload()
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='light')
  await page.locator('.event-row').first().waitFor()
  await theme.click()
  assert.equal(await option('Giao diện sáng').getAttribute('aria-pressed'),'true')
  await choose('Giao diện tối')
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark')
  await theme.click()
  await choose('Theo thiết bị')
  await page.emulateMedia({colorScheme:'light'})
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='light')
  assert.equal(await page.locator('.row-numbers b').allTextContents().then(x=>x.join(',')),'57,0')
  assert.deepEqual(errors,[])
})

test('a new member joins Workshop B and returns with the same private profile while demo login is off', {timeout:60000}, async t=>{
  const {browser,frontendUrl}=await startBrowser(t,'off')
  const page=await browser.newPage({viewport:{width:360,height:800},locale:'vi-VN'})
  page.setDefaultTimeout(6000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  const email='new-member@example.test'
  const password=randomUUID()
  const name='Thành viên thử'
  const drawer=page.getByRole('dialog')
  const button=(label)=>drawer.getByRole('button',{name:label,exact:true})
  const openWorkshop=()=>page.locator('.event-row').filter({hasText:'Solana Workshop'}).click()
  const openAccount=()=>page.locator('.identity').click()
  const close=()=>button('Đóng').click()
  await page.goto(frontendUrl)
  await page.getByRole('button',{name:'Tạo tài khoản',exact:true}).waitFor()
  await page.evaluate(()=>document.fonts.ready)
  const theme=page.getByRole('button',{name:'Giao diện',exact:true})
  const choices=page.getByRole('group',{name:'Chế độ giao diện'})
  for(const width of [280,360,390,410,421,700,1440]){
    await page.setViewportSize({width,height:800})
    const header=page.locator('.masthead')
    const headerBefore=await header.boundingBox()
    const trigger=await theme.boundingBox()
    const wordmark=await page.locator('.brand > span').boundingBox()
    assert.ok(trigger.y>=wordmark.y+wordmark.height||trigger.x>=wordmark.x+wordmark.width,`theme trigger clears the wordmark at ${width}px`)
    await theme.click()
    const menu=await choices.boundingBox()
    assert.ok(menu.x>=0&&menu.x+menu.width<=width,`menu fits the ${width}px viewport`)
    assert.ok(menu.y>trigger.y+trigger.height,`menu opens below its trigger at ${width}px`)
    assert.deepEqual(await header.boundingBox(),headerBefore)
    await page.mouse.click(4,260)
    assert.equal(await choices.isVisible(),false)
  }
  await theme.click()
  for(let index=0;index<4;index++)await page.keyboard.press('Tab')
  assert.equal(await choices.isVisible(),false)
  await page.setViewportSize({width:360,height:800})
  await openWorkshop()
  await button('Tạo tài khoản').click()
  assert.equal(await drawer.getByText('Chọn vai trò demo').count(),0)
  assert.equal(await drawer.getByRole('checkbox',{name:'Công khai hồ sơ thành viên'}).isChecked(),false)
  await drawer.getByLabel('Tên hiển thị').fill(name)
  await drawer.getByLabel('Email',{exact:true}).fill(email)
  await drawer.getByLabel('Mật khẩu',{exact:true}).fill(password)
  await button('Tạo tài khoản').click()
  await drawer.getByRole('heading',{name:'Solana Workshop',exact:true}).waitFor()
  assert.equal(await drawer.getByLabel('Người đăng ký').inputValue(),name)
  assert.equal(await drawer.getByLabel('Email của phiên này').inputValue(),email)
  await button('Xác nhận đăng ký').click()
  await button('Hủy đăng ký').waitFor()
  assert.deepEqual(await drawer.locator('.metrics strong').allTextContents(),['1','1','0'])
  await page.reload()
  await openWorkshop()
  await button('Hủy đăng ký').waitFor()
  await close()
  await openAccount()
  await button('Xem hồ sơ của tôi').click()
  await drawer.getByRole('heading',{name,exact:true}).waitFor()
  assert.equal(await drawer.locator('.score-box strong').textContent(),'1')
  await button('Quay lại').click()
  await button('Đăng xuất').click()
  await drawer.waitFor({state:'hidden'})

  await page.getByRole('navigation').getByRole('button',{name:'Thành viên'}).click()
  assert.equal(await page.locator('.person-card').filter({hasText:name}).count(),0)
  await page.getByRole('navigation').getByRole('button',{name:'Khám phá'}).click()
  await openWorkshop()
  await drawer.getByText('1 khách ẩn danh').waitFor()
  assert.equal(await drawer.getByText(name,{exact:true}).count(),0)
  await button('Tạo tài khoản').click()
  await drawer.getByLabel('Tên hiển thị').fill(name)
  await drawer.getByLabel('Email',{exact:true}).fill(email)
  await drawer.getByLabel('Mật khẩu',{exact:true}).fill(password)
  await button('Tạo tài khoản').click()
  await drawer.getByRole('alert').filter({hasText:/email/i}).waitFor()
  await close()
  await page.locator('.masthead').getByRole('button',{name:'Đăng nhập',exact:true}).click()
  await drawer.getByRole('heading',{name:'Đăng nhập',exact:true}).waitFor()
  await drawer.getByLabel('Email',{exact:true}).fill(email)
  await drawer.getByLabel('Mật khẩu',{exact:true}).fill(randomUUID())
  await button('Đăng nhập').click()
  await drawer.getByRole('alert').filter({hasText:/mật khẩu/i}).waitFor()
  await drawer.getByLabel('Mật khẩu',{exact:true}).fill(password)
  await button('Đăng nhập').click()
  await drawer.waitFor({state:'hidden'})
  await openWorkshop()
  await button('Hủy đăng ký').waitFor()
  assert.deepEqual(await drawer.locator('.metrics strong').allTextContents(),['1','1','0'])
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))
  assert.deepEqual(errors,[])
})
