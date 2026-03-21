import { FlashMessage } from 'skimpleton-forms';
import type { LayoutServerLoadEvent } from './$types.js';
import { DEMO_FILES } from './demo-files.server.js';
export const load = async (event: LayoutServerLoadEvent) => {
  const flashMessage = FlashMessage.get(event);
  // const demoFiles = await getDemoFiles();
  // console.log(demoFiles);
  return {
    flashMessage,
    DEMO_FILES
  };
};
