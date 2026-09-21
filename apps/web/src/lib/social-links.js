export function socialLinks(site) {
  return (site.socialLinks || []).filter((link) => link.name && link.url);
}
