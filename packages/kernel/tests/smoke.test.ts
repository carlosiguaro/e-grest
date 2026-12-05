import { describe, expect, it } from 'vitest';
import { KERNEL_PACKAGE } from '../index.js';

describe('kernel.smoke.workspace_ready', () => {
  it('expone el identificador del paquete kernel sin lógica de negocio', () => {
    expect(KERNEL_PACKAGE).toBe('@egrest/kernel');
  });
});
