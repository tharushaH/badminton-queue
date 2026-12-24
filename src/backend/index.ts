import { Backend } from './backend';
import { MockBackend } from './mockBackend';

const mock = new MockBackend();

/** Swap this for a real implementation of `Backend`. */
export const backend: Backend = mock;
/** Remove together with the demo panel once a real backend is connected. */
export const demo = mock.demo;
