const OBJ_COUNT = 100;
const ITERATIONS = 1000000;

function run_test() {
  const models = [];
  for(let i = 0; i < OBJ_COUNT; i++) {
    models[i] = {value: i};
  }

  const start_time = new Date().getTime();
  let total = 0;
  for(let i = 0; i < ITERATIONS; i++) {
    for(let j = 0; j < OBJ_COUNT; j++) {
      total += models[j].value;
    }
    for(let j = 0; j < OBJ_COUNT; j++) {
      models[j].value++;
    }
  }
  const end_time = new Date().getTime();
  const duration_ms = end_time - start_time;
  const iterations = ITERATIONS * OBJ_COUNT
  const iters_ms = iterations / duration_ms;
  console.log(`node: total ${total}, duration ${duration_ms}ms, iters/ms ${iters_ms}`)
}

run_test();
