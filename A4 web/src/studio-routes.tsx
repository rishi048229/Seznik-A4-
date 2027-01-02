import { Navigate, type RouteObject } from 'react-router';

import { page } from '~/lazy';
import { FEATURES } from '~/lib/features';

/**
 * Studio routes: the app's tabs (Home, Tattoos, Jobs, Me), the + menu and one route per tool.
 * Paths follow the phone app's screens (src/app). Each page loads as its own chunk.
 * All of them need an account (AccountGate in Layout.tsx) except /auth/* and "page not found" (`handle.open`).
 * `/use-cases` is the website's page, so the app's use-case browser lives at `/workspace/use-cases`.
 */

// Tabs and app screens
const Home = page(() => import('~/pages/Studio'), 'Studio');
const Tattoos = page(() => import('~/pages/studio/Tattoos'), 'Tattoos');
const TattooDetail = page(() => import('~/pages/studio/TattooDetail'), 'TattooDetail');
const Extract = page(() => import('~/pages/extract/Extract'), 'Extract');
const CleanWorksheet = page(() => import('~/pages/studio/CleanWorksheet'), 'CleanWorksheet');
const Stencil = page(() => import('~/pages/studio/Stencil'), 'Stencil');
const TattooClients = page(() => import('~/pages/studio/TattooClients'), 'TattooClients');
const TattooPapers = page(() => import('~/pages/studio/TattooPapers'), 'TattooPapers');
const TattooPaper = page(() => import('~/pages/studio/TattooPaper'), 'TattooPaper');
const Jobs = page(() => import('~/pages/Jobs'), 'Jobs');
const Profile = page(() => import('~/pages/studio/Profile'), 'Profile');
const Create = page(() => import('~/pages/studio/Create'), 'Create');
const Templates = page(() => import('~/pages/studio/Templates'), 'Templates');
const TemplatePage = page(() => import('~/pages/studio/Templates'), 'TemplatePage');
const StudioUseCases = page(() => import('~/pages/studio/UseCases'), 'StudioUseCases');
const Construction = page(() => import('~/pages/studio/Construction'), 'Construction');
const Scan = page(() => import('~/pages/studio/Scan'), 'Scan');
const Browser = page(() => import('~/pages/studio/Browser'), 'Browser');
const OfficeHub = page(() => import('~/pages/studio/Hubs'), 'OfficeHub');
const ShopHub = page(() => import('~/pages/studio/Hubs'), 'ShopHub');
const BusinessProfile = page(() => import('~/pages/studio/BusinessProfile'), 'BusinessProfile');

// Tools that were already on the web
const Agreements = page(() => import('~/pages/Agreements'), 'Agreements');
const AgreementEditor = page(() => import('~/pages/AgreementEditor'), 'AgreementEditor');
const PrinterSetup = page(() => import('~/pages/PrinterSetup'), 'PrinterSetup');
const PrintFile = page(() => import('~/pages/personal/PrintFile'), 'PrintFile');
const Poster = page(() => import('~/pages/personal/Poster'), 'Poster');
const Collage = page(() => import('~/pages/personal/Collage'), 'Collage');
const Labels = page(() => import('~/pages/business/Labels'), 'Labels');
const Notes = page(() => import('~/pages/business/Notes'), 'Notes');
const Bills = page(() => import('~/pages/business/Bills'), 'Bills');
const PriceTags = page(() => import('~/pages/business/ShopKit'), 'PriceTagsPage');
const Signs = page(() => import('~/pages/business/ShopKit'), 'SignsPage');
const Upi = page(() => import('~/pages/business/ShopKit'), 'UpiPage');
const VisitingCard = page(() => import('~/pages/business/Office'), 'VisitingCard');
const RentReceipt = page(() => import('~/pages/business/Office'), 'RentReceipt');
const SalarySlip = page(() => import('~/pages/business/Office'), 'SalarySlip');
const Certificate = page(() => import('~/pages/business/Office'), 'Certificate');
const Biodata = page(() => import('~/pages/personal/Biodata'), 'Biodata');
const Resume = page(() => import('~/pages/personal/Resume'), 'Resume');
const Cards = page(() => import('~/pages/personal/Cards'), 'Cards');
const IdPhotos = page(() => import('~/pages/personal/IdPhotos'), 'IdPhotos');
const ExamPhoto = page(() => import('~/pages/personal/ExamPhoto'), 'ExamPhoto');
const KidsHub = page(() => import('~/pages/tools/ToolHub'), 'KidsHub');
const StudyHub = page(() => import('~/pages/tools/ToolHub'), 'StudyHub');
const KidsTool = page(() => import('~/pages/tools/ToolPage'), 'KidsTool');
const StudyTool = page(() => import('~/pages/tools/ToolPage'), 'StudyTool');
const Stickers = page(() => import('~/pages/kids/Stickers'), 'Stickers');
const Charts = page(() => import('~/pages/kids/Charts'), 'Charts');
const Colouring = page(() => import('~/pages/kids/Colouring'), 'Colouring');
const Paper = page(() => import('~/pages/kids/Paper'), 'Paper');
const Store = page(() => import('~/pages/store/Store'), 'Store');
const Product = page(() => import('~/pages/store/Product'), 'Product');
const CanvasHub = page(() => import('~/pages/canvas/CanvasHub'), 'CanvasHub');
const CanvasEditor = page(() => import('~/pages/canvas/CanvasEditor'), 'CanvasEditor');
const SignIn = page(() => import('~/pages/account/AuthPages'), 'SignIn');
const SignUp = page(() => import('~/pages/account/AuthPages'), 'SignUp');
const Verify = page(() => import('~/pages/account/AuthPages'), 'Verify');
const PhoneCode = page(() => import('~/pages/account/AuthPages'), 'PhoneCode');
const PasswordSignIn = page(() => import('~/pages/account/AuthPages'), 'PasswordSignIn');
const Forgot = page(() => import('~/pages/account/AuthPages'), 'Forgot');
const Upload = page(() => import('~/pages/account/AuthPages'), 'Upload');
const GoogleReturn = page(() => import('~/pages/account/AuthPages'), 'GoogleReturn');
const Account = page(() => import('~/pages/account/Account'), 'Account');
const PlusPage = page(() => import('~/pages/account/PlusPage'), 'PlusPage');
const ConnectedAis = page(() => import('~/pages/account/ConnectedAis'), 'ConnectedAis');
const Assistant = FEATURES.assistant ? page(() => import('~/pages/assistant/Assistant'), 'Assistant') : null;
// PDF & Convert: converters, page tools and the PDF editor (signed in; daily limits)
const PdfHub = page(() => import('~/pages/pdf/PdfHub'), 'PdfHub');
const PdfEditor = page(() => import('~/pages/pdf/PdfEditor'), 'PdfEditor');
const PdfTool = page(() => import('~/pages/pdf/PdfTool'), 'PdfTool');
const CloudFiles = page(() => import('~/pages/files/CloudFiles'), 'CloudFiles');
const NotFound = page(() => import('~/pages/NotFound'), 'NotFound');

export const studioRoutes: RouteObject[] = [
  // Tabs
  { path: '/workspace', element: <Home /> },
  // Its old addresses
  { path: '/studio', element: <Navigate to="/workspace" replace /> },
  { path: '/studio/use-cases', element: <Navigate to="/workspace/use-cases" replace /> },
  { path: '/tattoos', element: <Tattoos /> },
  { path: '/jobs', element: <Jobs /> },
  { path: '/profile', element: <Profile /> },
  { path: '/me', element: <Navigate to="/profile" replace /> },

  // Account, and cloud sync for Plus
  { path: '/account', element: <Account /> },
  { path: '/account/plus', element: <PlusPage /> },
  { path: '/account/ai', element: <ConnectedAis /> },
  // Seznik Assistant: off in this version (lib/features.ts); old links go to the Studio
  { path: '/assistant', element: Assistant ? <Assistant /> : <Navigate to="/workspace" replace /> },
  { path: '/assistant/*', element: <Navigate to={FEATURES.assistant ? '/assistant' : '/workspace'} replace /> },
  { path: '/auth', element: <SignIn /> },
  { path: '/auth/sign-up', element: <SignUp /> },
  { path: '/auth/verify', element: <Verify /> },
  { path: '/auth/phone', element: <PhoneCode /> },
  { path: '/auth/password', element: <PasswordSignIn /> },
  { path: '/auth/forgot', element: <Forgot /> },
  { path: '/auth/upload', element: <Upload /> },
  { path: '/auth/google-return', element: <GoogleReturn /> },

  // App screens new to the web
  { path: '/create', element: <Create /> },
  { path: '/templates', element: <Templates /> },
  { path: '/templates/:id', element: <TemplatePage /> },
  { path: '/workspace/use-cases', element: <StudioUseCases /> },
  { path: '/tattoo', element: <Navigate to="/tattoos" replace /> },
  { path: '/tattoo/stencil', element: <Stencil /> },
  { path: '/tattoo/clients', element: <TattooClients /> },
  { path: '/tattoo/papers', element: <TattooPapers /> },
  { path: '/tattoo/paper', element: <TattooPaper /> },
  { path: '/tattoo/:id', element: <TattooDetail /> },
  { path: '/construction', element: <Construction /> },
  { path: '/scan', element: <Scan /> },
  { path: '/remove-handwriting', element: <CleanWorksheet /> },
  { path: '/browser', element: <Browser /> },
  { path: '/office', element: <OfficeHub /> },
  { path: '/shop-kit', element: <ShopHub /> },
  { path: '/shop', element: <ShopHub /> },
  { path: '/shop/price-tags', element: <PriceTags /> },
  { path: '/shop/signs', element: <Signs /> },
  { path: '/shop/upi', element: <Upi /> },
  { path: '/bills/business', element: <BusinessProfile /> },
  { path: '/invoice', element: <Navigate to="/bills" replace /> },
  { path: '/extract', element: <Extract /> },

  // Tools
  { path: '/agreements', element: <Agreements /> },
  { path: '/agreements/:doc', element: <AgreementEditor /> },
  { path: '/printer', element: <PrinterSetup /> },
  { path: '/print', element: <PrintFile /> },
  { path: '/poster', element: <Poster /> },
  { path: '/collage', element: <Collage /> },
  { path: '/labels', element: <Labels /> },
  { path: '/notes', element: <Notes /> },
  { path: '/bills', element: <Bills /> },
  { path: '/office/visiting-card', element: <VisitingCard /> },
  { path: '/office/rent-receipt', element: <RentReceipt /> },
  { path: '/office/salary-slip', element: <SalarySlip /> },
  { path: '/office/certificate', element: <Certificate /> },
  { path: '/biodata', element: <Biodata /> },
  { path: '/resume', element: <Resume /> },
  { path: '/cards', element: <Cards /> },
  { path: '/id-photos', element: <IdPhotos /> },
  { path: '/exam-photo', element: <ExamPhoto /> },
  { path: '/kids', element: <KidsHub /> },
  { path: '/kids/:id', element: <KidsTool /> },
  { path: '/study', element: <StudyHub /> },
  { path: '/study/:id', element: <StudyTool /> },
  { path: '/kids/stickers', element: <Stickers /> },
  { path: '/kids/charts', element: <Charts /> },
  { path: '/kids/colouring', element: <Colouring /> },
  { path: '/paper', element: <Paper /> },
  { path: '/store', element: <Store /> },
  { path: '/store/:id', element: <Product /> },
  { path: '/cart', element: <Navigate to="/store" replace /> },
  { path: '/canvas', element: <CanvasHub /> },
  { path: '/canvas/:id', element: <CanvasEditor /> },
  { path: '/files', element: <CloudFiles /> },
  { path: '/pdf', element: <PdfHub /> },
  { path: '/pdf/edit', element: <PdfEditor /> },
  { path: '/pdf/:tool', element: <PdfTool /> },
  { path: '*', element: <NotFound />, handle: { open: true } },
];
