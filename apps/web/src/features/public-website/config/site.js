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
export const EVENTS_PAGE_META = {
    id:'events',
    path:'/events',
    label:'Events',
    mainLabel:'Events and live registrations',
    title:'Events & Live Registrations | KCF KIIT',
    description:'Register for upcoming Katalyst Consulting Forum (KCF KIIT) events and explore completed case study competitions including Katadigm 1.0.',
    robots:'index, follow, max-image-preview:large',
    schemaType:'CollectionPage'
};
export const PRIVACY_POLICY_META = {
    id:'privacy',
    path:'/privacy',
    label:'Privacy Policy',
    mainLabel:'Privacy Policy',
    title:'Privacy Policy | KCF KIIT',
    description:'Privacy Policy for Katalyst Consulting Forum (KCF KIIT) and KCF Workspace, detailing how we collect, use, store, and protect visitor inquiry data and Google Sign-In account information.',
    robots:'index, follow, max-image-preview:large',
    schemaType:'WebPage'
};
export const TERMS_OF_SERVICE_META = {
    id:'terms',
    path:'/terms',
    label:'Terms of Service',
    mainLabel:'Terms of Service',
    title:'Terms of Service | KCF KIIT',
    description:'Terms of Service governing access to the Katalyst Consulting Forum (KCF KIIT) public website and invitation-only KCF Workspace.',
    robots:'index, follow, max-image-preview:large',
    schemaType:'WebPage'
};
export function absoluteUrl(path='/'){
    return new URL(path,SITE.url+'/').href;
}
