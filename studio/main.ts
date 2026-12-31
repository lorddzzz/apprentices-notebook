import { isWorker, serveWorker } from './run';

if (isWorker) serveWorker();
else {
  const { main } = await import('./cli');
  await main(process.argv.slice(2));
}
