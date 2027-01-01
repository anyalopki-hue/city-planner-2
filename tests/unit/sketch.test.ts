import "./setup";
import { expect, test } from "vitest";
import { baseCategories } from "../../src/lib/doc";
import { type Kind, sketch } from "../../src/lib/sketch";
const TODAY = "2027-01-01", around = { today: TODAY, categories: baseCategories(), currency: "USD" };
/** "H Read | 20 min | day": short enough to compare at a glance. */
const see = (text: string, hint?: Kind) => sketch(text, { ...around, ...(hint ? { hint } : {}) }).map((f) => { if (f.kind === "habit") { const h = f.habit, p = h.plans[0]!; return ["H " + h.name, h.type === "check" ? "" : h.type === "avoid" ? "avoid" : `${p.target} ${h.unit}`.trim(), p.every === "day" ? (p.days === 127 ? "" : `days ${p.days}`) : `${p.times}/${p.every}`, h.time ?? ""].filter(Boolean).join(" | "); } if (f.kind === "goal") return ["G " + f.goal.title, f.goal.type === "manual" ? "" : `${f.goal.target} ${f.goal.unit}`.trim(), f.goal.due === "2027-12-31" ? "" : f.goal.due].filter(Boolean).join(" | "); return ["T " + f.task.title, f.task.date, f.task.time, f.task.deadline && `by ${f.task.deadline}`, f.task.rule?.kind].filter(Boolean).join(" | "); }).map((x) => x.replace(/\u00a0/g, " "));

test("Russian: a few sentences become habits, goals and tasks", () => {
  expect(see("Каждый день читаю 20 минут, пью воду и делаю зарядку. Три раза в неделю хожу в зал. Хочу бросить курить. К концу года накопить 300 000 рублей. Завтра позвонить в банк.")).toEqual(["H Читать | 20 min", "H Пить воду | 8 glasses", "H Делать зарядку", "H Ходить в зал | 3/week", "H Не курить | avoid", "G Накопить 300 000 рублей | 300000 ₽", "T Позвонить в банк | 2027-01-02"]);
  expect(see("Мои привычки: вода, витамины, английский по пн, ср и пт, медитация по утрам 10 минут. Цели: выучить испанский, прочитать 24 книги, похудеть на 5 кг к июню. Задачи: купить молоко, хлеб и сыр, записаться к врачу в пятницу")).toEqual(["H Пить воду | 8 glasses", "H Витамины", "H Английский | days 21", "H Медитация | 10 min", "G Выучить испанский", "G Прочитать 24 книги | 24 книги", "G Похудеть на 5 кг | 5 кг | 2027-06-01", "T Купить молоко, хлеб и сыр", "T Записаться к врачу | 2027-01-08"]);
});
test("dictated text has no commas", () => {
  expect(see("хочу каждый день читать двадцать минут пить воду и бегать три раза в неделю")).toEqual(["H Читать | 20 min", "H Пить воду | 8 glasses", "H Бегать | 3/week"]);
  expect(see("пить витамины пить воду ходить в зал три раза в неделю читать книги перед сном не сидеть в телефоне")).toEqual(["H Пить витамины", "H Пить воду | 8 glasses", "H Ходить в зал | 3/week", "H Читать книги перед сном", "H Не сидеть в телефоне | avoid"]);
});
test("how often, how much and when", () => {
  expect(see("Встаю в 6, ложусь в 23:00, гуляю по 10 тысяч шагов, не ем после 20:00")).toEqual(["H Вставать в 6:00 | 06:00", "H Ложиться спать | 23:00", "H Гулять по 10 000 шагов | 10000 шагов", "H Не есть после 20:00 | avoid"]);
  expect(see("Раз в две недели ходить к психологу, раз в месяц генеральная уборка. Чистить зубы 2 раза в день. Рисую по выходным. Бегать через день. 30 минут хожу пешком")).toEqual(["H Ходить к психологу | 2/month", "H Генеральная уборка | 1/month", "H Чистить зубы | 2", "H Рисовать | days 96", "H Бегать | 4/week", "H Ходить пешком | 30 min"]);
  expect(see("раз в неделю убирать квартиру, каждый вечер гулять с собакой, выпивать 2 литра воды")).toEqual(["H Убирать квартиру | 1/week", "H Гулять с собакой", "H Пить воду | 2 литра"]);
  expect(see("Оплатить интернет 5 числа. Оплатить квартиру каждый месяц. Сдать отчёт до 15 января")).toEqual(["T Оплатить интернет | 2027-01-05", "T Оплатить квартиру | 2027-01-01 | monthly", "T Сдать отчёт | by 2027-01-15"]);
});
test("English", () => {
  expect(see("Every day I read 10 pages and drink water. Gym three times a week. By the end of the year save $5,000. Call the bank tomorrow. Quit smoking.")).toEqual(["H Read | 10 pages", "H Drink water | 8 glasses", "H Gym | 3/week", "G Save $5,000 | 5000", "T Call the bank | 2027-01-02", "H Quit smoking | avoid"]);
  expect(see("I want to meditate for 15 minutes every morning, run on mondays and thursdays, learn Spanish and sleep 8 hours. Buy milk and bread. Visit 3 countries this year")).toEqual(["H Meditate | 15 min", "H Run | days 9", "G Learn Spanish", "H Sleep | 480 min", "T Buy milk and bread", "G Visit 3 countries | 3 countries"]);
  expect(see("My habits are reading and yoga. My goals: save $10k, run a marathon by October. To do: renew passport, call mom on Sunday at 6pm")).toEqual(["H Reading", "H Yoga", "G Save $10,000 | 10000", "G Run a marathon | 2027-10-01", "T Renew passport", "T Call mom | 2027-01-03 | 18:00"]);
});
test("lists, repeats, greetings and nonsense", () => {
  expect(see("привычки\n- спать 8 часов\n- шахматы\n\nМои цели на год:\n1. Открыть студию\n2. Научиться готовить")).toEqual(["H Спать | 480 min", "H Шахматы", "G Открыть студию", "G Научиться готовить"]);
  expect(see("Пить воду! Пить воду, зарядка; зарядка")).toEqual(["H Пить воду | 8 glasses", "H Зарядка"]); expect(see("Привет, меня зовут Иван")).toEqual([]); for (const x of ["", "  ", "...", "1 января", "💪", ", , и", "каждый день"]) expect(see(x)).toEqual([]);
  expect(sketch("шахматы", around)[0]!.sure).toBe(false); expect(see("шахматы", "habit")).toEqual(["H Шахматы"]); expect(sketch("слово ".repeat(1200), around).length).toBeLessThan(61);
});
test("only categories that exist are used", () => {
  const one = [{ ...baseCategories()[0]!, id: "x", sphere: true, habits: true }]; for (const f of sketch("Читать каждый день, накопить 100 к концу года", { ...around, categories: one })) expect([f.habit.categoryId, f.goal.categoryId]).toEqual(["x", "x"]);
});
test("a long text is read fast enough to follow typing", () => { const t = "Каждый день читаю 20 минут, пью воду и делаю зарядку. Завтра позвонить в банк. ".repeat(70); const a = performance.now(); sketch(t, around); expect(performance.now() - a).toBeLessThan(400); });
