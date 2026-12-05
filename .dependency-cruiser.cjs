/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    // B-01a: domain/ no importa Node core (fs, crypto, http, etc.)
    {
      name: 'B-01-domain-no-node-core',
      comment: 'El dominio puro no puede depender de APIs nativas de Node.js.',
      severity: 'error',
      from: { path: '^packages/slices/[^/]+/domain' },
      to: { dependencyTypes: ['core'] },
    },
    // B-01b: domain/ solo importa su propio domain/ o @egrest/kernel
    {
      name: 'B-01-domain-puro',
      comment: 'slices/*/domain no importa nada externo: ni BD, ni framework, ni adaptadores, ni otra rebanada.',
      severity: 'error',
      from: { path: '^packages/slices/([^/]+)/domain' },
      to: {
        pathNot: [
          '^packages/slices/$1/domain',
          '^packages/kernel',
          '^node_modules/@egrest/kernel',
        ],
      },
    },
    // B-02: Entre rebanadas solo se importa el index.ts público
    {
      name: 'B-02-solo-api-publica-entre-rebanadas',
      comment: 'Una rebanada solo puede importar el index.ts público de otra rebanada.',
      severity: 'error',
      from: { path: '^packages/slices/([^/]+)/' },
      to: {
        path: '^packages/slices/(?!$1/)[^/]+/(?!index\\.ts$)',
      },
    },
    // B-03: Esquemas/tablas de persistencia no salen de los adaptadores de su propia rebanada
    {
      name: 'B-03-tablas-encapsuladas-por-rebanada',
      comment: 'Una rebanada no lee ni importa esquemas de tablas de otra rebanada.',
      severity: 'error',
      from: { path: '^packages/slices/([^/]+)/' },
      to: {
        path: '^packages/slices/(?!$1/)[^/]+/adapters',
      },
    },
    // B-04: Prohibido dependencias circulares entre módulos o rebanadas
    {
      name: 'B-04-sin-ciclos',
      comment: 'Las reacciones asíncronas ocurren por eventos declarados, nunca por ciclos de importación.',
      severity: 'error',
      from: { path: '^packages/' },
      to: { circular: true },
    },
    // B-05a: Ningún paquete puede importar apps/* (composition root)
    {
      name: 'B-05-packages-no-importa-apps',
      comment: 'Solo apps/* compone e inyecta adaptadores. Las rebanadas no conocen el composition root.',
      severity: 'error',
      from: { path: '^packages/' },
      to: { path: '^apps/' },
    },
    // B-05b: application/ no depende de adapters/ ni shared-infra/
    {
      name: 'B-05-application-no-conoce-adapters',
      comment: 'La capa application solo conoce domain/, events/, puertos y kernel.',
      severity: 'error',
      from: { path: '^packages/slices/[^/]+/application' },
      to: { path: '^(packages/slices/[^/]+/adapters|packages/shared-infra)' },
    },
    // B-05c: shared-infra no conoce ninguna rebanada de negocio
    {
      name: 'B-05-shared-infra-agnostico',
      comment: 'shared-infra provee transporte genérico y no puede depender de rebanadas.',
      severity: 'error',
      from: { path: '^packages/shared-infra' },
      to: { path: '^packages/slices' },
    },
    // B-05d: apps/* solo importa la superficie pública (index.ts) de cada rebanada
    {
      name: 'B-05-apps-solo-api-publica-de-rebanadas',
      comment: 'apps/* compone rebanadas por su index.ts público, no entrando a carpetas internas.',
      severity: 'error',
      from: { path: '^apps/' },
      to: { path: '^packages/slices/[^/]+/(?!index\\.ts$)' },
    },
    // B-06: kernel no importa rebanadas ni infraestructura
    {
      name: 'B-06-kernel-sin-negocio',
      comment: 'packages/kernel no contiene lógica de negocio ni depende de slices o shared-infra.',
      severity: 'error',
      from: { path: '^packages/kernel' },
      to: { path: '^(packages/slices|packages/shared-infra|apps)' },
    },
    // B-07: Prohibido importar cualquier carpeta utils/ o helpers/
    {
      name: 'B-07-prohibido-utils-compartido',
      comment: 'Prohibido el cajón de sastre utils/ o helpers/ compartido.',
      severity: 'error',
      from: {},
      to: { path: '(^|/)(utils|helpers)(/|$)' },
    },
  ],
  options: {
    doNotFollow: {
      path: 'node_modules',
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.base.json',
    },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'types', 'default'],
      mainFields: ['types', 'typings', 'module', 'main'],
    },
    reporterOptions: {
      text: {
        highlightFocused: true,
      },
    },
  },
};
