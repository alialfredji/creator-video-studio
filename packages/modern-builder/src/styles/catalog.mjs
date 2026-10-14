export const styleFilms = [
  {
    id: "SketchBuild",
    file: "modern-builder-living-avatar-sketch.mp4",
    title: "Build something real",
    width: 1080,
    height: 1920,
    fps: 30,
    seconds: 30,
    audio: "audio/sketch-score.wav",
    posterFrame: 126,
    reviewFrames: [
      0, 45, 105, 165, 240, 330, 390, 480, 555, 615, 705, 765, 840, 899,
    ],
    chapters: [
      { from: 0, to: 5 },
      { from: 5, to: 12 },
      { from: 12, to: 19 },
      { from: 19, to: 25 },
      { from: 25, to: 30 },
    ],
    cues: [
      0.4, 2.1, 5, 6.2, 8.9, 10.1, 12, 14.4, 16.3, 19, 20.5, 22.6, 25, 27.1,
    ],
  },
  {
    id: "BlueFieldNotes",
    file: "modern-builder-living-avatar-blue.mp4",
    title: "Field notes for builders",
    width: 1080,
    height: 1920,
    fps: 30,
    seconds: 15,
    audio: "audio/blue-score.wav",
    posterFrame: 180,
    reviewFrames: [0, 20, 45, 65, 90, 120, 180, 240, 285, 330, 375, 420, 449],
    chapters: [
      { from: 0, to: 2 },
      { from: 2, to: 3.5 },
      { from: 3.5, to: 7.5 },
      { from: 7.5, to: 11 },
      { from: 11, to: 12.5 },
      { from: 12.5, to: 15 },
    ],
    cues: [
      0.2, 0.75, 1.3, 1.85, 2.4, 3.5, 4.3, 7.5, 8.7, 9.5, 11, 11.6, 12.5, 13.2,
    ],
  },
];
export const publication = {
  brand: "Modern Builder",
  author: "Ali Alfredji",
  url: "alialf.substack.com",
  articles: [
    {
      title: "Stop being so afraid of vibe coding",
      label: "BUILDING",
      url: "https://alialf.substack.com/p/stop-being-so-afraid-of-vibe-coding",
    },
    {
      title: "You are still the Driver (AI won’t save you)",
      label: "JUDGMENT",
      url: "https://alialf.substack.com/p/you-are-still-the-driver-ai-wont",
    },
    {
      title: "The AI speed trap",
      label: "FOCUS",
      url: "https://alialf.substack.com/p/you-dont-have-an-ai-problem-you-have",
    },
  ],
};
