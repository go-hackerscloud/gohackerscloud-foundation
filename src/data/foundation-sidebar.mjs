// P2.2: one canonical sidebar, independent of the existing Explore page groups.
import {foundationModules} from './foundation-modules.mjs';
import {ghcExploreGroups} from './ghc-explore-navigation.mjs';
import {ghcCareerPathways,ghcCareerURL,ghcCertURL,ghcInterviewURL} from './ghc-career-pathways.mjs';
import {foundationPortfolioGroups,foundationPortfolioProjects,foundationPortfolioURL} from './foundation-portfolio-projects.mjs';

const link=(label,href)=>({label,link:href});
const group=(label,items,collapsed=true)=>({label,items,collapsed});
const exploreLinks=(id)=>ghcExploreGroups.find(item=>item.id===id).links.map(item=>link(item.label,item.href));
const moduleLinks=(category)=>foundationModules.filter(module=>module.category===category)
  .map(module=>link(module.id+' · '+module.title,module.link));
const stage=(label,category,number)=>group(label,[
  link('Stage '+number+' Overview','/learning-stages/'+category+'/'),
  ...moduleLinks(category),
]);
const roles=(url,suffix='')=>ghcCareerPathways.map(role=>link(role.title+suffix,url(role.id)));
const learning=exploreLinks('foundation');
const career=exploreLinks('careers');
const practical=exploreLinks('academy');
export const foundationSidebar = [
  group('Foundation',[
    link('Foundation Home','/'),
    link('Foundation Account','/account/'),
    link('My Learning','/my-learning/'),
    ...learning.filter(item=>item.link!=='/core-it-devops/'),
  ],false),
  group('Learning Tracks',[
    link('Overview · Three Learning Stages','/learning-stages/'),
    ...learning.filter(item=>item.link==='/core-it-devops/'),
    stage('01 · Core IT & DevOps','core',1),
    stage('02 · Cloud & Cybersecurity','security',2),
    stage('03 · Enterprise & Professional','professional',3),
    link('Full Lesson-by-Lesson Syllabus','/curriculum/#lesson-directory'),
  ]),
  group('Career Development',[
    ...career.filter(item=>item.link!=='/portfolio/'),
    group('Career Roadmaps',[
      link('Browse 9 Career Roadmaps','/learning-hub/career-paths/'),
      ...roles(ghcCareerURL),
    ]),
    group('Certification Guides',[
      link('Compare 9 Certification Paths','/learning-hub/certification-paths/'),
      ...roles(ghcCertURL,' · Certifications'),
    ]),
    group('Interview Preparation',[
      link('Browse 9 Interview Question Sets','/learning-hub/interview-paths/'),
      link('Complete Interview Handbook · 14 chapters','/learning-hub/it-interview/'),
      ...roles(ghcInterviewURL,' · Questions'),
    ]),
    group('Portfolio Projects',[
      ...career.filter(item=>item.link==='/portfolio/'),
      ...foundationPortfolioGroups.map(item=>group(item.title,foundationPortfolioProjects
        .filter(project=>project.group===item.id)
        .map(project=>link(project.shortTitle,foundationPortfolioURL(project.id))))),
    ]),
  ]),
  group('Practical Learning',[
    link('GHC Studio · Practice preview','/studio/'),
    group('Academy & GHC Labs',[
      ...practical.filter(item=>item.link==='/ghc-labs/'),
      link('How Labs Work','/ghc-labs/how-it-works/'),
      link('Explore 13 Academy Tracks','/ghc-labs/track-selection/'),
      link('Five Lab Video Guides','/ghc-labs/instructor-demo/'),
      link('Membership & FAQs','/ghc-labs/faq/'),
      ...practical.filter(item=>item.link==='/about-gohackerscloud/lab-directory/'),
    ]),
    ...practical.filter(item=>!['/ghc-labs/','/about-gohackerscloud/lab-directory/'].includes(item.link)),
  ]),
  group('About GoHackersCloud',[
    link('Explore Overview','/explore/'),
    ...exploreLinks('company'),
  ]),
];
export const sidebarLinks=(items=foundationSidebar)=>items.flatMap(item=>item.items?sidebarLinks(item.items):[item.link]);
