import {analyze} from './engine.js';
self.onmessage=event=>{
  try{postMessage({output:analyze(event.data)})}
  catch(e){postMessage({error:e.message})}
};
