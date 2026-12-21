module.exports = {
  forbidden: [
    {
      name: "types-imports-nothing",
      comment: "The shared course vocabulary has no runtime or package dependencies.",
      severity: "error",
      from: { path: "^src/course/types/" },
      to: { pathNot: "^src/course/types/" }
    },
    {
      name: "no-circular-dependencies",
      severity: "error",
      from: {},
      to: { circular: true }
    }
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: { extensions: [".ts", ".js"] }
  }
};
