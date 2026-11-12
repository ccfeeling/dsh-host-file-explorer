<div align="center">

[English](README.md) · [简体中文](README_zh.md) · [繁體中文](README_zh-TW.md) · [日本語](README_ja.md) · [한국어](README_ko.md) · [Türkçe](README_tr.md) · [Русский](README_ru.md) · [Tiếng Việt](README_vi.md) · **ไทย** · [Deutsch](README_de.md) · [Español](README_es.md) · [Français](README_fr.md) · [Українська](README_uk.md) · [Polski](README_pl.md) · [Português (Brasil)](README_pt-BR.md) · [العربية](README_ar.md) · [فارسی](README_fa.md) · [Bahasa Indonesia](README_id.md) · [Italiano](README_it.md)

# DSH ตัวสำรวจไฟล์ Host

### plugin ของ DeepSeek Harness ที่เพิ่มรายการในแถบด้านซ้ายเพื่อเลือกดูระบบไฟล์ของเครื่องที่ Harness ทำงานอยู่

[![ใบอนุญาต MIT](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)
[![รายการในแถบด้านข้าง](https://img.shields.io/badge/sidebar-entry-28-4CB1?style=flat-square)](#คุณสมบัติ)
[![การขนส่ง Host/Client Remote](https://img.shields.io/badge/transport-Host%2FClient_Remote-4CB1?style=flat-square)](#สถาปัตยกรรม)

</div>

---

เลือกดูระบบไฟล์ของเครื่อง host ได้จากภายใน Harness: รายการไดเรกทอรีพร้อมชนิด ขนาด และเวลาแก้ไขล่าสุด ตัวอย่างไฟล์ข้อความ และการสร้างโฟลเดอร์ การอ่านทุกครั้งผ่านช่องทาง Host/Client Remote ซึ่งเป็นขอบเขตเดียวกับที่เครื่องมือระบบไฟล์ของเอเจนต์ใช้เอง ดาวน์โหลดไฟล์เข้าเบราว์เซอร์ได้ และดูภาพตัวอย่างได้ในบรรทัดเดียว สามารถอัปโหลดไฟล์เข้าไดเรกทอรีที่เปิดอยู่ได้ ลากไฟล์มาวางบนแผงได้โดยตรง แผงจะอ่านไบต์แรกของไฟล์เพื่อดูว่าเป็นเนื้อหาอะไรจริง ๆ และโฟลเดอร์ที่เปิดอยู่ก็นับและส่งออกได้

![แผงไฟล์โฮสต์](assets/screenshot-1.png)

## คุณสมบัติ

| คุณสมบัติ | คำอธิบาย |
| --- | --- |
| ดาวน์โหลดไฟล์ | ส่งไฟล์ให้เบราว์เซอร์ผ่านเส้นทางไฟล์ที่ยืนยันตัวตนของ Harness เอง โดยคงชื่อไฟล์เดิมไว้ |
| ดูภาพตัวอย่าง | แสดงภาพ PNG, JPEG, GIF, WebP, AVIF หรือ SVG ในบรรทัดเดียว แทนที่จะอ่านเป็นข้อความ |
| การแสดงรายการไดเรกทอรี | แสดงไดเรกทอรีก่อน ตามด้วยไฟล์ แต่ละรายการมีขนาดและเวลาแก้ไขล่าสุด รายการที่ซ่อนอยู่จะถูกทำให้จาง |
| การนำทางตามพาธ | ข้ามไปยังพาธแบบสัมบูรณ์ ไปยังไดเรกทอรีระดับบน หรือใช้ทางลัดสำหรับ HOME, tmp, cwd และรากของระบบไฟล์ |
| ตัวอย่างไฟล์ | อ่านข้อมูล 256 KiB แรกของไฟล์ข้อความแล้วแสดงผล ไฟล์ไบนารีจะรายงานสถานะของตัวเองแทนการพิมพ์ข้อมูลที่อ่านไม่ออก |
| การสร้างโฟลเดอร์ | สร้างไดเรกทอรีย่อยที่มีชื่อเดียวภายในไดเรกทอรีปัจจุบัน |
| หลายภาษา | ข้อความที่แสดงทั้งหมดผ่าน `ctx.locale` แผงนี้มีสิบสองภาษาและเปลี่ยนตามภาษาของอินเทอร์เฟซ |
| อัปโหลดไฟล์ | ส่งไฟล์จากเบราว์เซอร์ไปยังไดเรกทอรีที่เปิดอยู่ ในคำสั่ง Remote เดียวที่พาบัตต์ของไฟล์ไปด้วย |
| ลากมาอัปโหลด | รับไฟล์และโฟลเดอร์ที่ลากมาวางบนแผง แล้วเขียนลงโฟลเดอร์ที่เปิดอยู่ |
| ตรวจเนื้อหาไฟล์ | อ่านไบต์แรกของไฟล์ รูปที่ถูกเปลี่ยนชื่อยังเป็นรูป และไฟล์ข้อความที่ไม่มีนามสกุลยังเป็นข้อความ |
| อัปโหลดอย่างปลอดภัย | ไบต์เดิมจะไม่ถูกเขียนซ้ำสองครั้ง: การอัปโหลดที่ซ้ำกับของเดิมจะคงเดิมไว้ ส่วนไบต์ที่ต่างกันจะถูกเขียนข้าง ๆ ใต้ชื่อว่างแรก |
| สรุปไดเรกทอรี | นับจำนวนไฟล์ โฟลเดอร์ และไบต์ของไดเรกทอรีที่เปิดอยู่ พร้อมบอกว่าชนิดไฟล์ใดกินพื้นที่มากที่สุด |
| ส่งออกรายการ | เขียนรายการที่เปิดอยู่เป็นไฟล์ CSV หรือ JSON ให้เบราว์เซอร์ดาวน์โหลด |
| ตัดบรรทัดยาว | สวิตช์ในส่วนตัวอย่างที่ตัดบรรทัดยาว และเบราว์เซอร์จะจดจำการเลือกไว้ |
| สร้างไฟล์ | สร้างไฟล์ว่างในไดเรกทอรีที่เปิดอยู่ ชื่อที่ถูกใช้แล้วจะไม่ถูกเขียนทับ |
| ค้นหาด้วยชื่อ | ค้นหาในต้นไม้ที่เปิดอยู่ไฟล์ที่ชื่อมีข้อความที่พิมพ์ไว้ |
| สถานะที่เก็บโค้ด | แสดงสาขาและไฟล์ที่เปลี่ยนแปลงของที่เก็บโค้ดที่ไดเรกทอรีที่เปิดอยู่อยู่ใน |
| คอนโซลคำสั่ง | รันคำสั่งในไดเรกทอรีที่เปิดอยู่ แล้วแสดงผลลัพธ์ของคำสั่งนั้น |

## การติดตั้ง

### ด้วย plugin manager (แนะนำ)

โคลน repository นี้ แล้วติดตั้งจาก plugin manager ของ Harness:

```bash
# clone
git clone https://github.com/ccfeeling/dsh-host-file-explorer.git

# install into a DSH profile (replace the profile name and path with yours)
dsh plugin --profile web add /path/to/dsh-host-file-explorer
```

การเรียก tool ที่ตรงกันคือ `plugin_manager { action: 'install_bundle', target: '<local path>' }`.

### จากตลาดปลั๊กอิน

ปลั๊กอินนี้ถูกรวมไว้ในรายการ [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin) ตลาดจึงติดตั้งจาก GitHub ได้โดยตรง:

```bash
dsh plugin --profile web add github:ccfeeling/dsh-host-file-explorer
```

### ในฐานะ dependency ของ profile

```jsonc ไฟล์ที่อัปโหลดเดินทางผ่านช่องทาง Remote เหมือนคำสั่งอื่น ไบต์ของไฟล์อยู่ในคำสั่งนั้นเอง ไม่ได้ผ่านเส้นทางไฟล์ของเบราว์เซอร์
// ~/.dsh/profiles/<profile>/package.json
{
  "dependencies": {
    "@local/dsh-host-file-explorer": "link:/abs/path/to/dsh-host-file-explorer"
  }
}
```

หลังติดตั้ง **ไอคอนโฟลเดอร์** จะปรากฏในแถบด้านข้าง ต่อจาก Plugins และ Schedules คลิกที่ไอคอนเพื่อเปิดแผงนี้

> **หมายเหตุ**: หาก profile ของคุณมี dependency ที่แจกจ่าย agent skills (ตัวอย่างเช่น `dsh-answer-me-with-html`) pnpm 10.11+ และ 12.x จะปฏิเสธการติดตั้งจนกว่าจะได้ประกาศไดเรกทอรี skills และจะล้มเหลวด้วย `ERR_PNPM_NO_AGENT_SKILLS_DIR` ปิดการเชื่อมโยง skill ของ pnpm เองได้ด้วย stanza เดียวใน `pnpm-workspace.yaml` ของ profile:
>
> ```yaml
> skills:
>   dirs: []
> ```

## สถาปัตยกรรม

plugin นี้เป็น DSH bundle มาตรฐานที่มีครึ่งหนึ่งเป็น Host และอีกครึ่งเป็น Client:

```
index.js   (Host)    ctx.hostFiles  ——  thirteen verbs over node:fs/promises
client.js  (Client)  sidebar entry + main panel + Remote namespace mount
```

ครึ่ง **Host** จัดให้มี service `ctx.hostFiles` และทำเครื่องหมาย verb ของมันสำหรับการขนส่งผ่าน Remote ด้วย prototype marker `@deepseek-ai/dsh-typert-protocol/remote-methods` เพื่อให้ gateway ค้นพบได้ในโหมด SRC:

| เมธอด | พารามิเตอร์ | ค่าที่ส่งกลับ |
| --- | --- | --- |
| `roots()` | — | ตำแหน่งที่เป็นที่รู้จักดี (HOME, tmp, cwd, รากของระบบไฟล์) |
| `list(path, signal)` | `path` | `{ path, parent, home, entries[{ name, path, kind, size, modified, mime, hidden }], truncated }` |
| `stat(path, signal)` | `path` | `{ path, kind, size, modified, mime }` |
| `read(path, signal)` | `path` | `{ path, size, modified, binary, truncated, text }` |
| `mkdir(path, name, signal)` | `path`, `name` | `{ path }` |
| `upload(path, name, data, signal)` | `path`, `name`, `data` | `{ path, name, size, deduplicated }` |
| `inspect(path, signal)` | `path` | `{ path, kind, mime, size, modified }` |
| `mkdirp(path, relative, signal)` | `path`, `relative` | `{ path }` |
| `limits()` | — | ขนาดไฟล์สูงสุดที่การดาวน์โหลดหนึ่งครั้งรองรับได้ |
| `createFile(path, name, signal)` | `path`, `name` | `{ path, name, size }` |
| `search(path, query, signal)` | `path`, `query` | `{ path, entries[{ name, path, kind, size, modified, mime, hidden }], truncated }` |
| `git(path, signal)` | `path` | `{ path, root, branch, changes[{ status, path }] }` |
| `exec(path, command, signal)` | `path`, `command` | `{ command, code, stdout, stderr }` |

`signal` ต้องเป็นพารามิเตอร์สุดท้าย: gateway จะอ่านลายเซ็นของเมธอดด้วย `Function.prototype.toString()` เพื่อหาพารามิเตอร์บนสาย และหากลายเซ็นผิดพลาดการเรียกนี้จะล้มเหลว

### ไฟล์มาถึงเบราว์เซอร์อย่างไร

หน้านี้ไม่เคยพาบัตไฟล์ผ่านช่องทาง Remote เลย มันถาม Host ถึงที่อยู่ของไฟล์บนเส้นทางไฟล์ที่ยืนยันตัวตนของ Harness เอง ซึ่งเป็นเส้นทางเดียวกับที่ตัวดูตัวอย่างเอกสารที่มาพร้อมใช้งานของ Harness ใช้กับภาพในเอกสาร Markdown จากนั้นเบราว์เซอร์จึงดึงไฟล์ด้วยเซสชันที่หน้านี้มีอยู่แล้ว การดาวน์โหลดจึงคงชื่อไฟล์เดิม และการดูตัวอย่างได้รับชนิดเนื้อหาของไฟล์จริง ภาพ PNG จึงแสดงผลเป็น PNG

หนึ่งการตอบกลับถูกจำกัดด้วยขนาดไบต์สูงสุดของไฟล์แนบใน Harness (ค่าเริ่มต้น 20 MiB) หน้านี้อ่านค่านั้นจาก Host แล้วปฏิเสธการดาวน์โหลดที่ใหญ่เกินไปพร้อมคำอธิบาย แทนที่จะเริ่มส่งข้อมูลที่จะล้มเหลวแน่นอน

ครึ่ง **Client** เขียน Typert Remote contribution ด้วยมือ mount ด้วย `ctx.remote.$mount(...)` แล้วจึงลงทะเบียนสองสล็อต:

- `sidebar.panellist`: id `host-files`, order `30`, พร้อมไอคอนโฟลเดอร์ของตัวเอง;
- `main`: key `host-files`, แผงที่ปุ่มในแถบด้านข้างเปิดขึ้นมา

### กับดักสองข้อที่ควรรู้

1. **namespace ไม่สามารถประกาศเป็น inject ของ plugin เองได้** `remote.hostFiles` ที่ถูก mount เป็น service ในตัวมันเอง และจะปรากฏก็ต่อเมื่อการ mount ของ plugin นี้ได้ทำงานแล้วเท่านั้น — fiber ที่รอมันอยู่จะไม่มีวันตื่นขึ้นมา ดังนั้น plugin จะไม่มีวันเริ่มทำงาน ให้อ่านด้วย `ctx.get('remote.hostFiles')` แทน ซึ่งเป็นจุดเข้า mixin ของ Cordis ที่อ่าน service จาก shared store โดยตรง:

   ```js
   const namespace = ctx.get('remote.hostFiles');
   ```

   plugin ที่แจกจ่ายมาสามารถเขียน `inject: ['remote.agentPresets']` ได้ก็เพราะมีแพ็กเกจอื่น mount namespace เหล่านั้น ซึ่งเปิดให้ผู้ใช้ประกาศ dependency ได้อย่างอิสระ

2. **ครึ่งฝั่งไคลเอนต์พึ่งบริการไคลเอนต์ของ Harness สองรายการ** แผงอ่านรายการเซสชัน (`@deepseek-ai/dsh-api-session-controller`) เพื่อเปิดในไดเรกทอรีทำงานของเซสชัน และแจ้ง `@deepseek-ai/dsh-client-ui-layout` ว่าตัวเองแสดงอยู่บนหน้าจอ แถบด้านขวาจึงถอยให้ ส่วนอื่นใช้เพียง `react` และ `zod`

## สิทธิ์และขอบเขต

- plugin อ่านระบบไฟล์ของ host ด้วย **สิทธิ์ของกระบวนการ Harness เอง**: มันสามารถอ่านทุกอย่างที่บัญชีผู้ใช้งานอยู่อ่านได้ นี่เป็นสิ่งที่ตัวสำรวจไฟล์ของ host ต้องเป็นอยู่โดยธรรมชาติ ดังนั้นจึงควรเปิดใช้งานเฉพาะบนเครื่องและบัญชีที่คุณเชื่อถือเท่านั้น
- ปลั๊กอินนี้ **อ่านอย่างเดียว นอกจากสิ่งที่หน้าเว็บเขียนเอง**: สร้างไฟล์หรือโฟลเดอร์ และอัปโหลดไฟล์ มันไม่แก้ ลบ หรือเปลี่ยนชื่อไฟล์ที่มีอยู่แล้ว การอัปโหลดจะไม่เขียนทับไฟล์เดิม แต่จะเขียนไว้ข้างๆ ใต้ชื่อที่ว่าง
- ปลั๊กอินนี้ **รันคำสั่ง** ในไดเรกทอรีที่เปิดอยู่ และอ่านสาขากับรายการเปลี่ยนแปลงของที่เก็บโค้ดรอบๆ ได้ คำสั่งคือคำสั่งที่ผู้ใช้พิมพ์เอง โดย Harness จำกัดไว้ที่ 20 วินาทีและผลลัพธ์ 64 KiB
- การแสดงรายการหนึ่งครั้งคืนรายการได้มากสุด 2000 รายการ และการแสดงตัวอย่างหนึ่งครั้งอ่านได้มากสุด 256 KiB
- หนึ่งการดาวน์โหลดรองรับได้ไม่เกินขนาดไบต์สูงสุดของไฟล์แนบใน Harness (ค่าเริ่มต้น 20 MiB) หากเกิน หน้าจะแจ้งเหตุผลก่อน

## การพัฒนา

```bash
node --check index.js
node --check client.js
npm pack --dry-run      # inspect the file list that actually ships
```

ในระหว่างการพัฒนาในเครื่อง profile จะชี้ไปยังไดเรกทอรีที่กำลังทำงานด้วย `link:` ดังนั้นหลังรีเฟรชเบราว์เซอร์ การแก้ไขก็จะมีผลทันที (โมดูล client มีเวอร์ชันตาม content hash)

## สัญญาอนุญาต

MIT ดูที่ [LICENSE](LICENSE).
