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
  </>
);
