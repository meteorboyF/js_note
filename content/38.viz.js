export default {
  graph: {
    type: 'modgraph', title: 'Load, link, evaluate', note: 'A dashed name exists but is still empty. A green name is ready to use. The model shows the order from the language standard. It leaves out the network and the cache.',
    cases: [
      { name: 'A shared file', files: {
        'main.js': 'import { total } from "./cart.js";\nimport { user } from "./user.js";\nconsole.log("main.js runs");',
        'cart.js': 'import { tax } from "./config.js";\nconsole.log("cart.js runs");\nexport const total = 100 + tax;',
        'user.js': 'import { tax } from "./config.js";\nconsole.log("user.js runs");\nexport const user = "Ada";',
        'config.js': 'console.log("config.js runs");\nexport const tax = 5;',
      } },
      { name: 'A circle that works', files: {
        'main.js': 'import { isEven } from "./even.js";\nconsole.log("main.js runs");',
        'even.js': 'import { isOdd } from "./odd.js";\nconsole.log("even.js runs");\nexport function isEven(n) {\n  return n === 0 || isOdd(n - 1);\n}',
        'odd.js': 'import { isEven } from "./even.js";\nconsole.log("odd.js runs");\nexport function isOdd(n) {\n  return n !== 0 && isEven(n - 1);\n}',
      } },
      { name: 'A circle that crashes', files: {
        'main.js': 'import { app } from "./app.js";\nconsole.log("main.js runs");',
        'app.js': 'import { menu } from "./menu.js";\nconsole.log("app.js runs");\nexport const title = "Shop";\nexport const app = title + menu;',
        'menu.js': 'import { title } from "./app.js";\nconsole.log("menu.js runs");\nexport const menu = title + " menu";',
      } },
      { name: 'Top-level await', files: {
        'main.js': 'import { data } from "./data.js";\nimport { ui } from "./ui.js";\nconsole.log("main.js runs");',
        'data.js': 'console.log("data.js starts");\nexport const data = await Promise.resolve(7);\nconsole.log("data.js goes on");',
        'ui.js': 'console.log("ui.js runs");\nexport const ui = "ready";',
      } },
      { name: 'A missing export', files: {
        'main.js': 'console.log("main.js runs");\nimport { add } from "./math.js";',
        'math.js': 'console.log("math.js runs");\nexport const sum = 1;',
      } },
    ],
  },
};
