import { handleMessage } from './router.js';

async function run() {
  const message = 'how do i sort a list of objects in python?';

  const { intentResult, finalResponse } = await handleMessage(message);

  console.log('Intent result:', intentResult);
  console.log('Final response:', finalResponse);
}

run();
