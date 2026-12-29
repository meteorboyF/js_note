const s = (code, run, say) => ({ code, run, say });
export default {
  validate: {
    type: 'stepper', title: 'From values to error messages', note: 'The yellow line runs next. Watch the object errors grow. The function knows nothing about the page.',
    code: `const rules = {
  name: (v) => (v === "" ? "Enter a name" : ""),
  age: (v) => (Number(v) >= 18 ? "" : "18 or older"),
};
function validate(values) {
  const errors = {};
  for (const field in rules) {
    const message = rules[field](values[field]);
    if (message) errors[field] = message;
  }
  return errors;
}
const errors = validate({ name: "Ada", age: "17" });
console.log(errors);`,
    steps: [
      [1, 'First, the rules are stored: one function for each field.'],
      [13, 'validate gets the values. The age is a text, as in every form.'],
      [6, 'We start without errors.'],
      [7, 'The loop goes through the names of the rules: name, then age.'],
      [8, 'field is "name". Its rule gets the value "Ada".'],
      [2, 'The rule for name runs. The text is not empty.'],
      [9, 'The message is the empty string. It is falsy, so no error is stored.'],
      [8, 'Now field is "age". Its rule gets the text "17".'],
      [3, 'Number("17") is 17. This is less than 18, so the rule returns a message.'],
      [9, 'The message is not empty, so the condition is true.'],
      [9, 'Now the message is stored under the name of the field.'],
      [11, 'The loop is finished. The object with the errors goes back.'],
      [14, 'An empty object would mean: everything is fine. Here, one field is wrong.'],
      [null, 'Done. Another function can now show the errors in the page.'],
    ],
  },
  error: {
    type: 'domtree', title: 'Connect an error with its field', note: 'Every step changes one attribute or text. Ask at each step: who can notice this change?',
    html: '<label for="mail">Email</label><input id="mail"><p id="mail-error"></p>',
    steps: [
      s('const input = document.querySelector("#mail");', (d, v) => { v.input = d.querySelector('#mail'); }, 'A label, a field and an empty place for the message. The empty place exists from the start.'),
      s('const error = document.querySelector("#mail-error");', (d, v) => { v.error = d.querySelector('#mail-error'); }, 'We have the field. Next we get the place for the message.'),
      s('error.textContent = "Enter an email address";', (d, v) => { v.error.textContent = 'Enter an email address'; }, 'Next, the message appears. This helps only people who see it.'),
      s('input.setAttribute("aria-invalid", "true");', (d, v) => { v.input.setAttribute('aria-invalid', 'true'); }, 'A screen reader on the field still says nothing about it. Next, we mark the field as wrong.'),
      s('input.setAttribute("aria-describedby", error.id);', (d, v) => { v.input.setAttribute('aria-describedby', v.error.id); }, 'Now it can say "invalid", but not why. Next, we connect the message with the field.'),
      s('error.textContent = "";', (d, v) => { v.error.textContent = ''; }, 'On the field, a screen reader can now read label, state and message. Then the user corrects the text, and we clean up.'),
      s('input.removeAttribute("aria-invalid");', (d, v) => { v.input.removeAttribute('aria-invalid'); }, 'The message is gone, but the field is still marked as wrong. This half-finished state is a common bug.'),
      { say: 'Clean again. aria-describedby can stay: it points to an empty element, so there is nothing to read.' },
    ],
  },
};
