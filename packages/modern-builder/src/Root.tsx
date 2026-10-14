import { Composition, Folder } from "remotion";
import {
  Film,
  ReviewScattered,
  ReviewFriction,
  ReviewOrganize,
  ReviewFlow,
  ReviewResolve,
} from "./Film";
import { SketchFilm } from "./styles/sketch/SketchFilm";
import { BlueFilm } from "./styles/blue/BlueFilm";
import { CharacterActions } from "./styles/CharacterActions";
import {
  SketchOpening,
  SketchPrototype,
  SketchLearning,
  SketchReview,
  SketchClosing,
} from "./styles/sketch/SketchScenes";
import {
  BlueOpening,
  BlueIdea,
  BlueReader,
  BlueArticles,
  BlueAction,
  BlueClosing,
} from "./styles/blue/BlueScenes";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Modern-Builder-Styles">
        <Composition
          id="AvatarActions"
          component={CharacterActions}
          durationInFrames={126}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="SketchBuild"
          component={SketchFilm}
          durationInFrames={900}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ audio: true }}
        />
        <Composition
          id="BlueFieldNotes"
          component={BlueFilm}
          durationInFrames={450}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ audio: true }}
        />
      </Folder>
      <Folder name="Sketch-Scene-Reviews">
        <Composition
          id="SketchOpening"
          component={SketchOpening}
          durationInFrames={150}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="SketchPrototype"
          component={SketchPrototype}
          durationInFrames={210}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="SketchLearning"
          component={SketchLearning}
          durationInFrames={210}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="SketchReview"
          component={SketchReview}
          durationInFrames={180}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="SketchClosing"
          component={SketchClosing}
          durationInFrames={150}
          fps={30}
          width={1080}
          height={1920}
        />
      </Folder>
      <Folder name="Blue-Scene-Reviews">
        <Composition
          id="BlueOpening"
          component={BlueOpening}
          durationInFrames={60}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="BlueIdea"
          component={BlueIdea}
          durationInFrames={45}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="BlueReader"
          component={BlueReader}
          durationInFrames={120}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="BlueArticles"
          component={BlueArticles}
          durationInFrames={105}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="BlueAction"
          component={BlueAction}
          durationInFrames={45}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="BlueClosing"
          component={BlueClosing}
          durationInFrames={75}
          fps={30}
          width={1080}
          height={1920}
        />
      </Folder>
      <Composition
        id="ScatteredToSystem"
        component={Film}
        durationInFrames={900}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          brand: "Modern Builder",
          conclusion: "Build the system. Repeat the result.",
          audio: true,
        }}
      />
      <Folder name="Scene-Reviews">
        <Composition
          id="Scattered"
          component={ReviewScattered}
          durationInFrames={120}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Friction"
          component={ReviewFriction}
          durationInFrames={150}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Organize"
          component={ReviewOrganize}
          durationInFrames={210}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Flow"
          component={ReviewFlow}
          durationInFrames={240}
          fps={30}
          width={1920}
          height={1080}
        />
        <Composition
          id="Resolve"
          component={ReviewResolve}
          durationInFrames={180}
          fps={30}
          width={1920}
          height={1080}
        />
      </Folder>
    </>
  );
};
