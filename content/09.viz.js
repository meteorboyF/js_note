export default {
  copy: {
    type: 'memory', title: 'Spread copies one level', note: 'Follow the arrows. Which objects have two arrows pointing at them?',
    code: `const user = { name: "Ada", address: { city: "London" } };
const copy = { ...user };
copy.name = "Grace";
copy.address.city = "Paris";
console.log(user.name, user.address.city);`,
    steps: [
      [1, 'We create an object with another object inside it.'],
      [2, 'user points to the outer object. The outer object points to the address.'],
      [3, 'The copy is a new outer object, but both point to the same address.'],
      [4, 'The name changed only in the copy, because each outer object has its own name.'],
      [5, 'The city changed for both. There is only one address.'],
      [null, 'It printed Ada Paris. Copy the inner object too: { ...user, address: { ...user.address } }.'],
    ],
  },
  destructure: {
    type: 'stepper', title: 'Destructuring creates variables', note: 'Watch which names appear in the variables, and which do not.',
    code: `const order = { id: 7, customer: { name: "Ada" } };
const { id, customer: { name }, status = "new" } = order;
const { id: orderId, ...rest } = order;
console.log(id, name, status, orderId);
console.log(Object.keys(rest));`,
    steps: [
      [1, 'We start with one object.'],
      [2, 'This line will read three values from order.'],
      [3, 'We have id, name and status. There is no variable customer: it was only the path to name.'],
      [4, 'id: orderId means "take id, call it orderId". rest holds everything else.'],
      [5, 'status was not in the object, so the default was used.'],
      [null, 'rest has only the key customer, because id was taken out.'],
    ],
  },
};
