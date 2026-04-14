export function getScenePalette(settings) {
  const byTime = {
    아침: {
      skyTop: "#9fd2fb",
      skyMid: "#d7f1ef",
      skyBottom: "#f7efae",
      skyAccent: "#fff6c4",
      fog: "#dcead8",
      ambientColor: "#f2f8dc",
      ambientIntensity: 1.75,
      sunColor: "#fff7c6",
      sunIntensity: 1.35,
      roadGlow: "#f6efb8",
      haze: "#edf6d2"
    },
    낮: {
      skyTop: "#eef8ff",
      skyBottom: "#3dafff",
      fog: "#a8d3ee",
      ambientColor: "#f2f9ff",
      ambientIntensity: 1.95,
      sunColor: "#fff8e8",
      sunIntensity: 1.72,
      roadGlow: "#edf7ff",
      haze: "#f4fbff"
    },
    노을: {
      skyTop: "#ffcf73",
      skyMid: "#ffb14a",
      skyBottom: "#f4871e",
      skyAccent: "#ffd978",
      fog: "#efb36b",
      ambientColor: "#ffd29a",
      ambientIntensity: 1.16,
      sunColor: "#ffd064",
      sunIntensity: 1,
      roadGlow: "#ffc45a",
      haze: "#f0b26a"
    },
    저녁: {
      skyTop: "#8d86a3",
      skyBottom: "#485879",
      fog: "#69718f",
      ambientColor: "#cfd8f0",
      ambientIntensity: 1.02,
      sunColor: "#b7c5ff",
      sunIntensity: 0.86,
      roadGlow: "#adc3ff",
      haze: "#bac4d8"
    },
    밤: {
      skyTop: "#0a1430",
      skyBottom: "#010205",
      fog: "#0a1321",
      ambientColor: "#6ca3ff",
      ambientIntensity: 0.58,
      sunColor: "#7fc7ff",
      sunIntensity: 0.32,
      roadGlow: "#45caff",
      haze: "#11203d"
    },
    새벽: {
      skyTop: "#a6b7c3",
      skyBottom: "#607386",
      fog: "#7a8d9e",
      ambientColor: "#cfdded",
      ambientIntensity: 0.92,
      sunColor: "#d8e6ff",
      sunIntensity: 0.6,
      roadGlow: "#b5cde0",
      haze: "#c4d3df"
    }
  };

  const bySeason = {
    봄: {
      road: "#292e35",
      roadSheen: "#ffd7e8",
      guardrail: "#9ba7b5",
      terrain: "#d9b7c8",
      tree: "#d9a2bd",
      treeShadow: "#ae7f97",
      water: "#668ca1",
      cliff: "#475059",
      cliffFar: "#69758a",
      mount: "#7b8397",
      ridge: "#6a786f",
      seaRidge: "#506278",
      particle: "#ffd1e4",
      seaHighlight: "#c9ecff"
    },
    여름: {
      road: "#272d33",
      roadSheen: "#b8f0ff",
      guardrail: "#96a2ae",
      terrain: "#39563a",
      tree: "#2f6b36",
      treeShadow: "#214c27",
      water: "#4b86aa",
      cliff: "#465156",
      cliffFar: "#61718a",
      mount: "#586476",
      ridge: "#476352",
      seaRidge: "#4d6072",
      particle: "#95caff",
      seaHighlight: "#d7f7ff"
    },
    가을: {
      road: "#2b2e35",
      roadSheen: "#ffcb90",
      guardrail: "#8c969f",
      terrain: "#5c4738",
      tree: "#c96c34",
      treeShadow: "#8d4c24",
      water: "#556f82",
      cliff: "#5b5146",
      cliffFar: "#756251",
      mount: "#747088",
      ridge: "#6e5138",
      seaRidge: "#685647",
      particle: "#f3a24c",
      seaHighlight: "#ffe2b5"
    },
    겨울: {
      road: "#2f353d",
      roadSheen: "#d9ecff",
      guardrail: "#b8c2ce",
      terrain: "#cfd7dd",
      tree: "#eef5ff",
      treeShadow: "#cad3de",
      water: "#86a7bc",
      cliff: "#9099a0",
      cliffFar: "#aeb8c6",
      mount: "#b4c0d2",
      ridge: "#d6dce3",
      seaRidge: "#9aa9b7",
      particle: "#ffffff",
      seaHighlight: "#effbff"
    }
  };

  return {
    ...byTime[settings.timeOfDay],
    ...bySeason[settings.season]
  };
}
