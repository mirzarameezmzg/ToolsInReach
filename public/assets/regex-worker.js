'use strict';

self.onmessage = ({data: {text, pattern, flags}}) => {
  try {
    const regex = new RegExp(pattern, flags.includes('g') ? flags : flags + 'g');
    const matches = Array.from(text.matchAll(regex), item => ({
      match: item[0], index: item.index, groups: item.slice(1)
    }));
    self.postMessage({matches});
  } catch (error) {
    self.postMessage({error: error.message});
  }
};
