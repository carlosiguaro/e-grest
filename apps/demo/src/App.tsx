import { KERNEL_PACKAGE } from '@egrest/kernel';

export function App() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-3 p-6">
      <h1 className="text-2xl font-bold tracking-tight">E-GREST</h1>
      <p className="text-sm text-stone-600">
        Entorno base verificado (E2). Listo para iniciar M0 / D0.
      </p>
      <p className="font-mono text-xs text-stone-500">kernel: {KERNEL_PACKAGE}</p>
    </main>
  );
}
