import seed from '../content/published-seed.json' with {type:'json'};

export const SITE = seed.find(
    e=>e.type === 'site-settings'
).payload;

export const ROUTE_LIST = seed.filter(
    e=>e.type === 'page'
).map(e=>e.payload);

export const ROUTES = Object.fromEntries(
    ROUTE_LIST.map(route=>[route.id,route])
);
export const ROUTES_BY_PATH = Object.fromEntries(
    ROUTE_LIST.map(route=>[route.path,route])
);
export const NOT_FOUND_META = {
    id:'not-found',
    path:null,
    label:'Not found',
    mainLabel:'Page not found',
    title:'Page Not Found | KCF KIIT',
    description:'The requested KCF KIIT page could not be found.',
    robots:'noindex, follow'
};
export const MEMBERS_COMING_SOON_META = {
    id:'members-coming-soon',
    path:'/members',
    label:'Members',
    mainLabel:'Members directory coming soon',
    title:'Members Coming Soon | KCF KIIT',
    description:'The KCF KIIT members directory is coming soon.',
    robots:'noindex, follow',
    schemaType:'WebPage'
};
export function absoluteUrl(path='/'){
    return new URL(path,SITE.url+'/').href;
}
