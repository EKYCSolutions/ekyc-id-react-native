// Web is not supported yet (see the package CLAUDE.md). Every call fails with a clear message.
const unsupported = (name: string) => () => {
  throw new Error(`ekyc-id-react-native: ${name} is not supported on web.`);
};

export default new Proxy(
  {},
  {
    get: (_target, property) => unsupported(String(property)),
  }
) as typeof import('./EkycIdReactNativeModule').default;
