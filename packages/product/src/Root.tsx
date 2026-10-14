import React from 'react';
import { Composition, Folder } from 'remotion';
import { MySocialLaunch } from './MySocialLaunch';
import { FILM, FILM_LEN } from './film';
import { AUDITION_LEN, LogoRevealAudition } from './Audition';
import { MySocialReel, MySocialReelSafeCheck, MySocialReelShort, MySocialReelShortSafeCheck } from './films/reel/Reel';
import { REEL_FILM, REEL_LEN } from './films/reel/film';
import { REEL_SHORT_FILM, REEL_SHORT_LEN } from './films/reel/short';
import { MySocialLaunchShortMusic, MySocialReelShortMusic, MySocialReelShortMusicSafeCheck, REEL_SHORT_MUSIC_LEN, SHORT_MUSIC_LEN } from './films/reel/shortMusic';
import { LAUNCH_SHORT_FILM, LAUNCH_SHORT_LEN, MySocialLaunchShort } from './films/launchShort';
import { REEL } from './lib/canvas';
import { SHOWREEL_LEN, Showreel, ShowreelElectric, ShowreelNight, ShowreelSafeCheck } from './films/showreel/Showreel';
import { KIT, kitCatalogue } from './kit';
import { SceneTrack } from './lib/SceneTrack';
import { BrandDeal, BRAND_DEAL_FRAMES } from './films/talk/brand-deal/Film';
import { MediaKit, MEDIA_KIT_FRAMES } from './films/talk/media-kit/Film';
import { Consistent, CONSISTENT_FRAMES } from './films/talk/consistent/Film';
import { NoIdea, NO_IDEA_FRAMES } from './films/talk/no-idea/Film';
import { ClaudeMachine, CLAUDE_MACHINE_FRAMES } from './films/talk/claude-machine/Film';
import { SCENES as MEDIA_KIT_SCENES } from './films/talk/media-kit/edit';
import { HomeTopicMap } from './films/home-topic-map/Film';
import { HOME_TOPIC_FPS, HOME_TOPIC_FRAMES } from './films/home-topic-map/data';
import { HomeContent, HomeRepurpose } from './films/home-content-flow/Film';
import { FPS as CONTENT_FPS, FRAMES as CONTENT_FRAMES } from './films/home-content-flow/data';
import { HomePerformance, HomeAudience } from './films/home-insight-flow/Film';
import { FPS as INSIGHT_FPS, FRAMES as INSIGHT_FRAMES } from './films/home-insight-flow/data';
import { Tribute, TRIBUTE_FRAMES, TRIBUTE_SCENES } from './films/tribute/Film';
import { TheIdea, IDEA_FRAMES, IDEA_SCENES } from './films/idea/Film';
import { Answer, ANSWER } from './films/answer/Answer';
import { AnswerWide, ANSWER_WIDE } from './films/answer/AnswerWide';
import { durationFor } from './films/answer/spec';
import { SPECS as ANSWER_SPECS, compositionId as answerId } from './films/answer/specs';
import { LinkToolsFilm, LINK_TOOLS_FRAMES } from './films/answer/link-tools/Film';

/**
 * Mysocial films. Each scene is also registered on its own so it can be opened
 * and trimmed in Studio; double-click a scene in the main timeline to jump to it.
 * Scene order and lengths come from film.ts.
 */
export const RemotionRoot: React.FC = () => (
  <>
    <Folder name="HomeIntelligence">
      <Composition id="Home-Content-Desktop" component={HomeContent} durationInFrames={CONTENT_FRAMES} fps={CONTENT_FPS} width={1200} height={900} />
      <Composition id="Home-Content-Mobile" component={HomeContent} durationInFrames={CONTENT_FRAMES} fps={CONTENT_FPS} width={900} height={900} />
      <Composition id="Home-Repurpose-Desktop" component={HomeRepurpose} durationInFrames={CONTENT_FRAMES} fps={CONTENT_FPS} width={1200} height={900} />
      <Composition id="Home-Repurpose-Mobile" component={HomeRepurpose} durationInFrames={CONTENT_FRAMES} fps={CONTENT_FPS} width={900} height={900} />
      <Composition id="Home-Performance-Desktop" component={HomePerformance} durationInFrames={INSIGHT_FRAMES} fps={INSIGHT_FPS} width={1200} height={900} />
      <Composition id="Home-Performance-Mobile" component={HomePerformance} durationInFrames={INSIGHT_FRAMES} fps={INSIGHT_FPS} width={900} height={900} />
      <Composition id="Home-Audience-Desktop" component={HomeAudience} durationInFrames={INSIGHT_FRAMES} fps={INSIGHT_FPS} width={1200} height={900} />
      <Composition id="Home-Audience-Mobile" component={HomeAudience} durationInFrames={INSIGHT_FRAMES} fps={INSIGHT_FPS} width={900} height={900} />
      <Composition id="Home-TopicMap-Desktop" component={HomeTopicMap} durationInFrames={HOME_TOPIC_FRAMES} fps={HOME_TOPIC_FPS} width={1200} height={900} />
      <Composition id="Home-TopicMap-Mobile" component={HomeTopicMap} durationInFrames={HOME_TOPIC_FRAMES} fps={HOME_TOPIC_FPS} width={900} height={900} />
    </Folder>
    <Composition id="MySocialLaunch" component={MySocialLaunch} durationInFrames={FILM_LEN} fps={30} width={1920} height={1080} />
    <Folder name="MySocialLaunch-Scenes">
      {FILM.map(({ id, component, frames }) => (
        <Composition key={id} id={id} component={component} durationInFrames={frames} fps={30} width={1920} height={1080} />
      ))}
    </Folder>
    <Folder name="MySocialLaunchShort">
      <Composition id="MySocialLaunchShort" component={MySocialLaunchShort} durationInFrames={LAUNCH_SHORT_LEN} fps={30} width={1920} height={1080} />
      <Composition id="MySocialLaunchShortMusic" component={MySocialLaunchShortMusic} durationInFrames={SHORT_MUSIC_LEN} fps={30} width={1920} height={1080} />
      {LAUNCH_SHORT_FILM.filter(({ id }) => ['Wide-06c-Images', 'Wide-06d-Why', 'Wide-06e-Asking', 'Wide-06f-Across'].includes(id)).map(({ id, component, frames }) => (
        <Composition key={id} id={id} component={component} durationInFrames={frames} fps={30} width={1920} height={1080} />
      ))}
    </Folder>
    <Folder name="MySocialReel">
      <Composition id="MySocialReel" component={MySocialReel} durationInFrames={REEL_LEN} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      <Composition id="MySocialReel-SafeCheck" component={MySocialReelSafeCheck} durationInFrames={REEL_LEN} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      {REEL_FILM.map(({ id, component, frames }) => (
        <Composition key={id} id={id} component={component} durationInFrames={frames} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      ))}
    </Folder>
    <Folder name="MySocialReelShort">
      <Composition id="MySocialReelShort" component={MySocialReelShort} durationInFrames={REEL_SHORT_LEN} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      <Composition id="MySocialReelShort-SafeCheck" component={MySocialReelShortSafeCheck} durationInFrames={REEL_SHORT_LEN} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      <Composition id="MySocialReelShortMusic" component={MySocialReelShortMusic} durationInFrames={REEL_SHORT_MUSIC_LEN} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      <Composition id="MySocialReelShortMusic-SafeCheck" component={MySocialReelShortMusicSafeCheck} durationInFrames={REEL_SHORT_MUSIC_LEN} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      {/* only the scene the short doesn't share with the reel */}
      {REEL_SHORT_FILM.filter(({ id }) => ['Short-05c-Ready', 'Short-06c-Images', 'Short-06d-Why', 'Short-06e-Asking', 'Short-06f-Across'].includes(id)).map(({ id, component, frames }) => (
        <Composition key={id} id={id} component={component} durationInFrames={frames} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      ))}
    </Folder>
    <Folder name="Showreel">
      <Composition id="Showreel" component={Showreel} durationInFrames={SHOWREEL_LEN} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      <Composition id="Showreel-Night" component={ShowreelNight} durationInFrames={SHOWREEL_LEN} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      <Composition id="Showreel-Electric" component={ShowreelElectric} durationInFrames={SHOWREEL_LEN} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      <Composition id="Showreel-SafeCheck" component={ShowreelSafeCheck} durationInFrames={SHOWREEL_LEN} fps={REEL.fps} width={REEL.width} height={REEL.height} />
    </Folder>
    {/* The scene kit (src/kit, KIT.md): every scene in 9:16 and 16:9, props editable in Studio
        (text, theme: light | night | electric), plus one catalogue reel per look. */}
    <Folder name="Kit">
      {(['light', 'night', 'electric'] as const).map((theme) => {
        const scenes = kitCatalogue(theme);
        const Catalogue: React.FC = () => <SceneTrack scenes={scenes} />;
        return (
          <Composition
            key={theme}
            id={`Kit-Catalogue-${theme}`}
            component={Catalogue}
            durationInFrames={scenes.reduce((n, s) => n + s.frames, 0)}
            fps={REEL.fps}
            width={REEL.width}
            height={REEL.height}
          />
        );
      })}
      {KIT.map(({ id, component, frames, props }) => (
        <Composition key={id} id={`Kit-${id}`} component={component} defaultProps={{ ...props, theme: 'light' as const }} durationInFrames={frames} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      ))}
      {KIT.map(({ id, component, frames, props }) => (
        <Composition key={`${id}-wide`} id={`Kit-${id}-Wide`} component={component} defaultProps={{ ...props, theme: 'light' as const }} durationInFrames={frames} fps={30} width={1920} height={1080} />
      ))}
    </Folder>
    {/* Talking-head films (ADR-005): a take in a window, word-timed captions, one graphic per beat. */}
    <Folder name="Talk">
      <Composition id="Talk-BrandDeal" component={BrandDeal} durationInFrames={BRAND_DEAL_FRAMES} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      <Composition id="Talk-MediaKit" component={MediaKit} durationInFrames={MEDIA_KIT_FRAMES} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      <Composition id="Talk-Consistent" component={Consistent} durationInFrames={CONSISTENT_FRAMES} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      <Composition id="Talk-NoIdea" component={NoIdea} durationInFrames={NO_IDEA_FRAMES} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      <Composition id="Talk-ClaudeMachine" component={ClaudeMachine} durationInFrames={CLAUDE_MACHINE_FRAMES} fps={REEL.fps} width={REEL.width} height={REEL.height} />
    </Folder>
    {/* Each scene of the media-kit film on its own, at its own pace, for Studio (scenes live in src/kit/talk/mk). */}
    <Folder name="MediaKit-Scenes">
      {MEDIA_KIT_SCENES.map((s) => (
        <Composition key={s.id} id={`MediaKit-${s.id}`} component={s.component} durationInFrames={s.frames} fps={REEL.fps} width={REEL.width} height={REEL.height} />
      ))}
    </Folder>
    {/* "Here's to the creators.": the 40 s YouTube tribute ad, cut to the song's beat (films/tribute/HANDOFF.md). */}
    <Folder name="Tribute">
      <Composition id="Tribute" component={Tribute} durationInFrames={TRIBUTE_FRAMES} fps={30} width={1920} height={1080} />
      {TRIBUTE_SCENES.map(({ id, component, frames }) => (
        <Composition key={id} id={id} component={component} durationInFrames={frames} fps={30} width={1920} height={1080} />
      ))}
    </Folder>
    {/* "The Idea": the hand-drawn version of the tribute ad, a stick-figure creator in a notebook (films/idea/TREATMENT.md). */}
    <Folder name="TheIdea">
      <Composition id="TheIdea" component={TheIdea} durationInFrames={IDEA_FRAMES} fps={30} width={1920} height={1080} />
      {IDEA_SCENES.map(({ id, component, frames }) => (
        <Composition key={id} id={id} component={component} durationInFrames={frames} fps={30} width={1920} height={1080} />
      ))}
    </Folder>
    {/* Answer films (MS-881): one search question answered from a spec (films/answer/spec.ts), faceless, 9:16 for
        Shorts/TikTok/Reels and 16:9 with chapters for YouTube. A new family = a spec file listed in films/answer/specs.ts;
        each one registers as AnswerText-<Id> and AnswerTextWide-<Id> (the generic text cut, rejected as the
        final look on 2026-10-13). Answer-LinkTools is cut 2: ten scene files under films/answer/link-tools
        built from its BRIEF.md by one agent per scene. */}
    <Folder name="Answer">
      <Composition id="Answer-LinkTools" component={LinkToolsFilm} durationInFrames={LINK_TOOLS_FRAMES} fps={ANSWER.fps} width={ANSWER.width} height={ANSWER.height} />
      {ANSWER_SPECS.map((spec) => (
        <React.Fragment key={spec.id}>
          <Composition
            id={`AnswerText-${answerId(spec.id)}`}
            component={Answer}
            defaultProps={{ spec }}
            calculateMetadata={({ props }) => ({ durationInFrames: durationFor(props.spec) })}
            durationInFrames={durationFor(spec)}
            fps={ANSWER.fps}
            width={ANSWER.width}
            height={ANSWER.height}
          />
          <Composition
            id={`AnswerTextWide-${answerId(spec.id)}`}
            component={AnswerWide}
            defaultProps={{ spec }}
            calculateMetadata={({ props }) => ({ durationInFrames: durationFor(props.spec) })}
            durationInFrames={durationFor(spec)}
            fps={ANSWER_WIDE.fps}
            width={ANSWER_WIDE.width}
            height={ANSWER_WIDE.height}
          />
        </React.Fragment>
      ))}
    </Folder>
    <Folder name="Auditions">
      <Composition id="Audition-LogoReveal" component={LogoRevealAudition} durationInFrames={AUDITION_LEN} fps={30} width={1920} height={1080} />
    </Folder>
  </>
);
