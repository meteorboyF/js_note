export default {
  cors: {
    type: 'cors', title: 'Will the browser allow it?', note: 'Pick a request and the headers of the server. Then step through. Yellow marks the newest message. The rules are compared with real Chrome.',
    start: { target: 'other', method: 'PUT', header: 'json', credentials: 'same-origin', allowOrigin: 'exact', allowMethods: 'list', allowHeaders: 'list', allowCredentials: 'none' },
  },
};
