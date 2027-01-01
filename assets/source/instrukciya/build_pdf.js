// Собирает два PDF со снимками из эмуляции (образцовые данные, не настоящие цены):
//   docs/instrukciya-sotrudnik.pdf — простая инструкция для сотрудника
//     (☰ «📘 Инструкция» у сотрудника, «📘 Инструкция для сотрудника» в «Сотрудниках»);
//   docs/prezentaciya.pdf — короткая презентация программы для коллектива.
// Запуск: node assets/source/instrukciya/build_pdf.js (нужен Playwright с Chromium).
// Снимки — assets/source/instrukciya/shots/*.jpg.
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");

const SHOTS = path.join(__dirname, "shots");
const DOCS = path.join(__dirname, "..", "..", "..", "docs");
const img = (n) => `data:image/jpeg;base64,${fs.readFileSync(path.join(SHOTS, n + ".jpg")).toString("base64")}`;
const LINK = "https://nizamay.github.io/model2/";

const BASE_CSS = `
* { box-sizing: border-box; }
body { margin: 0; font-family: "Noto Sans", "DejaVu Sans", Arial, sans-serif; color: #1d2433; }
b { color: #0f1a2e; }
.page { page-break-after: always; position: relative; overflow: hidden; }
.page:last-child { page-break-after: auto; }
.shot { border-radius: 18px; border: 2px solid #d5dbe5; box-shadow: 0 4px 16px rgba(0,0,0,.08); }
.tip { background: #eef4ff; border-left: 6px solid #2f6fe4; border-radius: 10px; padding: 10px 14px; }
.warn { background: #fff4e5; border-left: 6px solid #e08a00; border-radius: 10px; padding: 10px 14px; }
`;

// ---- Инструкция сотрудника: A5, одна мысль на страницу, крупный шрифт ----
const staffPages = [
  { title: "DoorCalc", sub: "Инструкция для сотрудника", cover: true, body: `
    <p>Программа считает цену двери, делает спецификацию и ценник.</p>
    <p><b>Что нужно:</b></p>
    <ul><li>телефон с браузером <b>Chrome</b>;</li><li><b>личный пароль</b> — его даст администратор;</li><li><b>файл</b> от администратора — он пришлёт его в MAX.</li></ul>
    <p class="tip">Всё делается один раз. Потом программа просто открывается.</p>` },
  { title: "1. Откройте программу", shot: "s_gate", body: `
    <p>В Chrome откройте ссылку:</p><p class="link">${LINK}</p>
    <p>Появится окно <b>«Откройте проект от администратора»</b>.</p>
    <p class="tip">Совет: в Chrome нажмите <b>⋮</b> (три точки) → <b>«Добавить на главный экран»</b>. Появится значок программы.</p>` },
  { title: "2. Сохраните файл", body: `
    <p>Администратор пришлёт файл, например <b>doorcalc-anna-…txt</b>.</p>
    <p>В MAX <b>нажмите на файл и держите</b> → <b>«Сохранить»</b> (или «Скачать»).</p>
    <p class="warn"><b>Не открывайте</b> файл в самом MAX — телефон напишет, что нечем открыть. Файл открывают из программы (следующий шаг).</p>
    <p>Сохранённый из MAX файл лежит в <b>«Загрузках»</b> (Download). В окне выбора файла он обычно виден сразу в «Недавних».</p>` },
  { title: "3. Откройте файл в программе", shot: "s_open_dlg", body: `
    <p>Нажмите <b>«📂 Открыть проект»</b> → выберите файл.</p>
    <p>Введите <b>свой личный пароль</b> (от администратора) → <b>«Открыть»</b> → <b>«ОК»</b>.</p>
    <p>Программа перезапустится — цены и модели на месте.</p>
    <p class="tip">Пароль вводится <b>один раз</b>: телефон его запомнит, и следующие файлы откроются сами. Большие и маленькие буквы не важны.</p>` },
  { title: "4. Посчитайте дверь", shot: "s_calc", body: `
    <p>Выберите по очереди:</p>
    <p><b>Раздел → Модель → Материал → Цвет → Стекло → Размер</b>.</p>
    <p>Цена внизу: <b>«Итоговая стоимость»</b>.</p>
    <p class="tip">Ползунки двигаются только если подержать палец на них — так ничего не собьётся случайно.</p>` },
  { title: "5. Спецификация", shot: "s_spec", body: `
    <p>Нажмите <b>«Сохранить в спецификацию»</b>. Так можно добавить несколько дверей.</p>
    <p>Меню <b>☰</b> → <b>«Спецификация»</b>: впишите заказчика → <b>«Сохранить спецификацию»</b>.</p>
    <p>Потом её можно <b>отправить</b> или <b>распечатать</b>.</p>` },
  { title: "6. Ценник", shot: "s_tag", body: `
    <p>На странице расчёта нажмите <b>«🏷️ Ценник»</b>.</p>
    <p>Ценник можно сохранить, распечатать или отправить.</p>
    <p>Свои реквизиты (ИП, адрес, телефон): меню <b>☰</b> → <b>«🏷️ Реквизиты (шапка)»</b>.</p>` },
  { title: "7. Меню", shot: "s_menu", body: `
    <p>Все страницы — в меню <b>☰</b> (три полоски вверху справа).</p>
    <p><b>Сравнение</b> — записать цены других магазинов и сравнить.</p>
    <p><b>«📂 Открыть проект»</b> — открыть новый файл от администратора.</p>
    <p><b>«🩺 Отправить журнал администратору»</b> — если что-то сломалось.</p>` },
  { title: "8. Срок доступа", shot: "s_warn", body: `
    <p>У программы есть срок. <b>За неделю</b> до конца появится предупреждение.</p>
    <p>Скажите администратору — он пришлёт новый файл. Откройте его, как в шаге 3.</p>
    <p class="warn">Когда срок закончится, данные программы на телефоне <b>удалятся</b>. Новый файл всё вернёт.</p>` },
  { title: "Если что-то не так", body: `
    <p><b>«Файл не открыт»</b> — проверьте пароль от администратора.</p>
    <p><b>«Файл старше уже открытого»</b> — откройте самый новый файл.</p>
    <p><b>Цены не те</b> — попросите у администратора новый файл.</p>
    <p><b>Программа выглядит по-старому</b> — закройте вкладку и откройте ссылку снова.</p>
    <p class="tip">Не получается — позвоните администратору.</p>` },
];

function staffHtml() {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>${BASE_CSS}
  @page { size: 148mm 210mm; margin: 0; }
  .page { width: 148mm; height: 210mm; padding: 11mm 10mm 9mm; }
  h1 { font-size: 25pt; margin: 0 0 4mm; color: #2f6fe4; }
  p, li { font-size: 15.5pt; line-height: 1.4; margin: 0 0 3mm; }
  ul { padding-left: 7mm; margin: 0 0 3mm; }
  .tip, .warn { font-size: 14pt; }
  .link { font-size: 15pt; font-weight: 700; color: #2f6fe4; word-break: break-all; }
  .row { display: flex; gap: 6mm; align-items: flex-start; }
  .row .txt { flex: 1; }
  .row .shot { width: 62mm; flex: none; }
  .cover h1 { font-size: 40pt; margin-top: 14mm; }
  .cover h2 { font-size: 20pt; color: #555; margin: 0 0 10mm; font-weight: 600; }
  .num { position: absolute; bottom: 5mm; right: 10mm; font-size: 10pt; color: #999; }
  </style></head><body>${staffPages.map((p, i) => `<div class="page${p.cover ? " cover" : ""}">
    <h1>${p.title}</h1>${p.sub ? `<h2>${p.sub}</h2>` : ""}
    ${p.shot ? `<div class="row"><div class="txt">${p.body}</div><img class="shot" src="${img(p.shot)}"></div>` : p.body}
    <div class="num">${i + 1} / ${staffPages.length}</div></div>`).join("")}</body></html>`;
}

// ---- Презентация: 16:9, крупно, мало текста --------------------------
const slides = [
  { title: "DoorCalc", sub: "Расчёт межкомнатных дверей — для всего коллектива", shots: ["a_calc", "a_scene"], cover: true },
  { title: "Что умеет программа", points: ["Расчёт цены двери за минуту", "Спецификация и ценник — отправить или распечатать", "Сравнение с ценами других магазинов", "2D-картинка: дверь в комнате"], shots: ["a_calc", "a_spec"] },
  { title: "Данные — не в программе", points: ["В программе по ссылке нет ни цен, ни каталога", "Новый телефон видит только «Откройте проект»", "Всё приходит зашифрованным файлом от администратора", "Программа лёгкая: 1,2 МБ"], shots: ["s_gate"] },
  { title: "Администратор и сотрудник", points: ["Администратор: цены, фото, сотрудники, рассылка", "Сотрудник: расчёт, спецификация, сравнение, ценник", "У каждого свои реквизиты в шапке"], shots: ["a_menu", "s_menu"] },
  { title: "Сотрудники по филиалам", points: ["Список разбит по филиалам", "Поиск по имени, номеру, филиалу", "У каждого сотрудника — свой пароль"], shots: ["a_staff", "a_staff_search"] },
  { title: "Срок доступа", points: ["Шкала: 1 неделя или 1–12 месяцев", "Отсчёт — с первой отправки", "«Продлить» — новый срок с даты окончания", "«Отключить» — удержание + пароль"], shots: ["a_staff_add", "a_staff"] },
  { title: "Отправить сотруднику", points: ["«📤 Отправить» у сотрудника", "С 2D или без 2D", "«Поделиться» → MAX", "Личный пароль — сообщением или устно"], shots: ["a_send_choice", "a_file_ready"] },
  { title: "Сотрудник открывает файл", points: ["«📂 Открыть проект» → личный пароль", "Пароль вводится один раз — телефон запомнит", "Чужой пароль — файл не откроется", "Старый файл после нового — не откроется"], shots: ["s_open_dlg", "s_calc"] },
  { title: "Когда срок кончается", points: ["За неделю — предупреждение", "В день окончания данные удаляются", "Новый файл от администратора всё возвращает"], shots: ["s_warn", "s_expired"] },
  { title: "Главное правило администратора", points: ["Регулярно: ☰ → «💾 Скачать проект (копия)»", "Храните копию у себя (например, в MAX)", "Копию никому не пересылайте", "Пароль администратора — никому"], shots: ["a_passwords", "a_header"] },
];

function slidesHtml() {
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>${BASE_CSS}
  @page { size: 297mm 167mm; margin: 0; }
  .page { width: 297mm; height: 167mm; padding: 12mm 14mm; display: flex; gap: 10mm; background: linear-gradient(135deg, #f7f9fd, #eaf0fb); }
  .txt { flex: 1; display: flex; flex-direction: column; justify-content: center; }
  h1 { font-size: 32pt; margin: 0 0 7mm; color: #2f6fe4; }
  .cover h1 { font-size: 54pt; }
  h2 { font-size: 21pt; font-weight: 600; color: #333; margin: 0; line-height: 1.35; }
  ul { margin: 0; padding: 0; list-style: none; }
  li { font-size: 19pt; line-height: 1.35; margin: 0 0 5mm; padding-left: 11mm; position: relative; }
  li::before { content: ""; position: absolute; left: 0; top: 2.4mm; width: 5mm; height: 5mm; border-radius: 50%; background: #2f6fe4; }
  .pics { display: flex; gap: 6mm; align-items: center; }
  .pics .shot { height: 140mm; width: auto; }
  .num { position: absolute; bottom: 5mm; right: 8mm; font-size: 11pt; color: #99a; }
  </style></head><body>${slides.map((s, i) => `<div class="page${s.cover ? " cover" : ""}">
    <div class="txt"><h1>${s.title}</h1>${s.sub ? `<h2>${s.sub}</h2>` : ""}${s.points ? `<ul>${s.points.map((p) => `<li>${p}</li>`).join("")}</ul>` : ""}</div>
    <div class="pics">${s.shots.map((n) => `<img class="shot" src="${img(n)}">`).join("")}</div>
    <div class="num">${i + 1} / ${slides.length}</div></div>`).join("")}</body></html>`;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  for (const [html, out] of [[staffHtml(), "instrukciya-sotrudnik.pdf"], [slidesHtml(), "prezentaciya.pdf"]]) {
    await p.setContent(html, { waitUntil: "load" });
    await p.pdf({ path: path.join(DOCS, out), preferCSSPageSize: true, printBackground: true });
    console.log(out, (fs.statSync(path.join(DOCS, out)).size / 1e6).toFixed(2), "МБ");
  }
  await b.close();
})();
