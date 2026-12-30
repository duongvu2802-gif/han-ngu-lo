import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Route, Routes } from 'react-router-dom';
import './index.css';
import Layout from './components/Layout';
import { Loading } from './components/Han';
import { setupPwa } from './lib/pwa';
const Home = lazy(() => import('./pages/Home'));
const Learn = lazy(() => import('./pages/Learn'));
const LevelPage = lazy(() => import('./pages/LevelPage'));
const LessonPage = lazy(() => import('./pages/LessonPage'));
const PinyinCourse = lazy(() => import('./pages/PinyinCourse'));
const PinyinLessonPage = lazy(() => import('./pages/PinyinCourse').then(m => ({ default: m.PinyinLessonPage })));
const Review = lazy(() => import('./pages/Review'));
const GrammarList = lazy(() => import('./pages/Grammar'));
const GrammarPage = lazy(() => import('./pages/Grammar').then(m => ({ default: m.GrammarPage })));
const ReadingList = lazy(() => import('./pages/Reading'));
const ReadingPage = lazy(() => import('./pages/Reading').then(m => ({ default: m.ReadingPage })));
const HanziList = lazy(() => import('./pages/Hanzi'));
const HanziDetail = lazy(() => import('./pages/Hanzi').then(m => ({ default: m.HanziDetail })));
const Dictionary = lazy(() => import('./pages/Dictionary'));
const Tests = lazy(() => import('./pages/Tests'));
const TestPage = lazy(() => import('./pages/Tests').then(m => ({ default: m.TestPage })));
const Resources = lazy(() => import('./pages/Resources'));
const About = lazy(() => import('./pages/Resources').then(m => ({ default: m.About })));
const Me = lazy(() => import('./pages/Me'));
const Listening = lazy(() => import('./pages/Listening'));
const Practice = lazy(() => import('./pages/Practice'));
const Results = lazy(() => import('./pages/Results'));
const Mistakes = lazy(() => import('./pages/Mistakes'));
const HanViet = lazy(() => import('./pages/HanViet'));

setupPwa();

// HashRouter: works on any static host without server rewrites.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="learn" element={<Learn />} />
          <Route path="pinyin" element={<PinyinCourse />} />
          <Route path="pinyin/:id" element={<PinyinLessonPage />} />
          <Route path="level/:lv" element={<LevelPage />} />
          <Route path="lesson/:id" element={<LessonPage />} />
          <Route path="review" element={<Review />} />
          <Route path="grammar" element={<GrammarList />} />
          <Route path="grammar/:lv/:no" element={<GrammarPage />} />
          <Route path="reading" element={<ReadingList />} />
          <Route path="reading/:id" element={<ReadingPage />} />
          <Route path="hanzi" element={<HanziList />} />
          <Route path="hanzi/:c" element={<HanziDetail />} />
          <Route path="dict" element={<Dictionary />} />
          <Route path="tests" element={<Tests />} />
          <Route path="results/:id?" element={<Results />} />
          <Route path="mistakes" element={<Mistakes />} />
          <Route path="hanviet" element={<HanViet />} />
          <Route path="test/:kind/:lv?/:unit?" element={<TestPage />} />
          <Route path="resources" element={<Resources />} />
          <Route path="about" element={<About />} />
          <Route path="me" element={<Me />} />
          <Route path="listening" element={<Listening />} />
          <Route path="practice" element={<Practice />} />
          <Route path="*" element={<div className="card p-8 text-center">Không tìm thấy trang. <a className="underline text-brand" href="#/">Về trang chủ</a></div>} />
        </Route>
      </Routes>
      </Suspense>
    </HashRouter>
  </StrictMode>,
);
