import React from 'react';
import { Composition, Folder } from 'remotion';
import { Hero, HERO_FRAMES } from './compositions/Hero';
import { FPS, FORMATS } from './compositions/formats';
import { Reel, REEL_FRAMES } from './compositions/Reel';
import { TikTok, TIKTOK_FRAMES } from './compositions/TikTok';
import { Behance, BEHANCE_FRAMES } from './compositions/Behance';
import { Showcase, SHOWCASE_FRAMES } from './compositions/Showcase';
import { DirectionBoard, PaletteBoard } from './compositions/Boards';
import { LogoStudy, StudyA, StudyB, StudyC, STUDY_FRAMES } from './compositions/Studies';
import { V2Lab } from './v2/compositions/Lab';
import { HeroV2, HERO_V2_FRAMES } from './v2/compositions/HeroV2';
import { ReelV2, REEL_V2_FRAMES } from './v2/compositions/ReelV2';
import { TikTokV2, TIKTOK_V2_FRAMES } from './v2/compositions/TikTokV2';
import { ShowcaseV2, SHOWCASE_V2_FRAMES } from './v2/compositions/ShowcaseV2';
import { BehanceV2, BEHANCE_V2_FRAMES } from './v2/compositions/BehanceV2';

export const Root: React.FC = () => (
  <>
    <Folder name="01-Website">
      <Composition id="HeroDesktop" component={Hero} defaultProps={{ orientation: 'desktop' as const }} durationInFrames={HERO_FRAMES} fps={FPS} {...FORMATS.landscape} />
      <Composition id="HeroMobile" component={Hero} defaultProps={{ orientation: 'mobile' as const }} durationInFrames={HERO_FRAMES} fps={FPS} {...FORMATS.vertical} />
    </Folder>
    <Folder name="02-Instagram">
      <Composition id="Reel" component={Reel} durationInFrames={REEL_FRAMES} fps={FPS} {...FORMATS.vertical} />
    </Folder>
    <Folder name="03-TikTok">
      <Composition id="TikTok" component={TikTok} defaultProps={{ hook: 'a' as const }} durationInFrames={TIKTOK_FRAMES} fps={FPS} {...FORMATS.vertical} />
      <Composition id="TikTokHookA" component={TikTok} defaultProps={{ hook: 'a' as const }} durationInFrames={90} fps={FPS} {...FORMATS.vertical} />
      <Composition id="TikTokHookB" component={TikTok} defaultProps={{ hook: 'b' as const }} durationInFrames={90} fps={FPS} {...FORMATS.vertical} />
    </Folder>
    <Folder name="04-Behance">
      <Composition id="Behance" component={Behance} durationInFrames={BEHANCE_FRAMES} fps={FPS} {...FORMATS.landscape} />
    </Folder>
    <Folder name="05-Portfolio">
      <Composition id="Showcase" component={Showcase} durationInFrames={SHOWCASE_FRAMES} fps={FPS} {...FORMATS.landscape} />
    </Folder>
    <Folder name="00-Studies">
      <Composition id="StudyA-Material" component={StudyA} durationInFrames={STUDY_FRAMES} fps={FPS} {...FORMATS.landscape} />
      <Composition id="StudyB-Typography" component={StudyB} durationInFrames={STUDY_FRAMES} fps={FPS} {...FORMATS.landscape} />
      <Composition id="StudyC-Identity" component={StudyC} durationInFrames={STUDY_FRAMES} fps={FPS} {...FORMATS.landscape} />
      <Composition id="PaletteBoard" component={PaletteBoard} durationInFrames={120} fps={FPS} {...FORMATS.landscape} />
      <Composition id="DirectionBoard" component={DirectionBoard} durationInFrames={120} fps={FPS} {...FORMATS.landscape} />
      <Composition id="LogoStudy" component={LogoStudy} durationInFrames={STUDY_FRAMES} fps={FPS} {...FORMATS.landscape} />
    </Folder>
    <Folder name="V2">
      <Composition id="V2-HeroDesktop" component={HeroV2} durationInFrames={HERO_V2_FRAMES} fps={FPS} {...FORMATS.landscape} />
      <Composition id="V2-HeroMobile" component={HeroV2} durationInFrames={HERO_V2_FRAMES} fps={FPS} {...FORMATS.vertical} />
      <Composition id="V2-Reel" component={ReelV2} durationInFrames={REEL_V2_FRAMES} fps={FPS} {...FORMATS.vertical} />
      <Composition id="V2-TikTok" component={TikTokV2} defaultProps={{ hook: 'a' as const }} durationInFrames={TIKTOK_V2_FRAMES} fps={FPS} {...FORMATS.vertical} />
      <Composition id="V2-TikTokHookA" component={TikTokV2} defaultProps={{ hook: 'a' as const }} durationInFrames={90} fps={FPS} {...FORMATS.vertical} />
      <Composition id="V2-TikTokHookB" component={TikTokV2} defaultProps={{ hook: 'b' as const }} durationInFrames={90} fps={FPS} {...FORMATS.vertical} />
      <Composition id="V2-Showcase" component={ShowcaseV2} durationInFrames={SHOWCASE_V2_FRAMES} fps={FPS} {...FORMATS.landscape} />
      <Composition id="V2-Behance" component={BehanceV2} durationInFrames={BEHANCE_V2_FRAMES} fps={FPS} {...FORMATS.landscape} />
      <Composition id="V2-Lab" component={V2Lab} durationInFrames={210} fps={FPS} {...FORMATS.landscape} />
    </Folder>
  </>
);
