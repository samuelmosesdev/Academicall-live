/** Only existing user destinations participate in feature navigation. */
export const USER_ROUTE_FEATURES = {
  '/courses':'courses','/programme':'programme','/groups':'groups','/materials':'materials',
  '/vault':'vault','/news':'news','/news/desk':'news','/house-desk':'aspirantHouse',
  '/secretariat':'secretariat','/practice':'practice','/reading-hub':'readingHub',
  '/reference':'reference','/timetable':'timetable','/course-rep':'courseRep',
  '/house':'aspirantHouse','/choices':'choices','/utme':'utme','/upgrade':'upgrade','/redeem':'upgrade',
};
export const ADMIN_ROUTE_FEATURES = {
  '/admin/cbt-builder':['practice'],'/admin/utme-bank':['utme'],
  '/admin/documents':['readingHub'],'/admin/files':['materials','readingHub'],
  '/admin/courses':['courses'],'/admin/academics':['courses','programme','choices'],
  '/admin/houses':['aspirantHouse'],'/admin/feeds':['programme'],
  '/admin/payments':['upgrade'],'/admin/access-cards':['upgrade'],
  '/news/desk':['news'],'/secretariat':['secretariat'],
};
export function featureForUserPath(pathname){
  const paths=Object.keys(USER_ROUTE_FEATURES).sort((a,b)=>b.length-a.length);
  return USER_ROUTE_FEATURES[paths.find(p=>pathname===p||pathname.startsWith(p+'/'))]||null;
}
export function adminControlIsActive(pathname,isOn){
  const key=Object.keys(ADMIN_ROUTE_FEATURES).sort((a,b)=>b.length-a.length).find(p=>pathname===p||pathname.startsWith(p+'/'));
  return !key||ADMIN_ROUTE_FEATURES[key].some(isOn);
}
export const POLICY_PARENT_FEATURES = {'utme.subjects':'utme','utme.questions':'utme','library.read':'readingHub','practice.start':'practice','timetable.view':'timetable'};
