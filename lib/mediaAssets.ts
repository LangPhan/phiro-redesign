import type { StaticImageData } from 'next/image';
import type { MediaKey } from './assetCatalog';

import heroLoungeImg from '@/src/assets/images/hero_scandinavian_lounge_1796148589370.jpg';
import diningTableImg from '@/src/assets/images/cgi_oak_dining_table_1796148589512.jpg';
import modularSofaImg from '@/src/assets/images/cgi_modular_sofa_env_1796148589976.jpg';
import pendantLampImg from '@/src/assets/images/cgi_pendant_lamp_brass_1796148590503.jpg';
import boucleArmchairImg from '@/src/assets/images/cgi_boucle_armchair_studio_1796148591273.jpg';
import oakSideboardImg from '@/src/assets/images/cgi_sideboard_storage_1796148592078.jpg';

export interface MediaAssetEntry {
  image: StaticImageData;
  alt: string;
  caption: string;
}

export const MEDIA_REGISTRY: Record<MediaKey, MediaAssetEntry> = {
  hero_lounge: {
    image: heroLoungeImg,
    alt: 'Photorealistic CGI Scandinavian living room with sculpted white oak and chalk bouclé lounge chair',
    caption: 'Solvang Lounge Chair · Daylight Limestone Gallery',
  },
  dining_table: {
    image: diningTableImg,
    alt: 'Studio CGI render of Danish solid white oak dining table with tapered legs',
    caption: 'Aarhus Dining Table · Natural Oil Oak',
  },
  modular_sofa: {
    image: modularSofaImg,
    alt: 'CGI architectural interior of a sunlit Copenhagen loft with Belgian linen modular sofa',
    caption: 'Oslo Modular Sofa · Copenhagen Loft Environment',
  },
  pendant_lamp: {
    image: pendantLampImg,
    alt: 'Studio CGI render of brushed brass and frosted opal glass sculptural pendant light',
    caption: 'Skagen Opal Pendant · Anisotropic Brushed Brass',
  },
  boucle_armchair: {
    image: boucleArmchairImg,
    alt: 'Three-quarter CGI studio shot of curved smoked walnut armchair with off-white bouclé upholstery',
    caption: 'Vejle Lounge Armchair · Smoked Walnut & Kvadrat Bouclé',
  },
  oak_sideboard: {
    image: oakSideboardImg,
    alt: 'Studio CGI render of fluted natural oak sideboard credenza on matte charcoal steel legs',
    caption: 'Kolding Fluted Sideboard · Quarter-Sawn White Oak',
  },
};
