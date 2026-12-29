const files = import.meta.glob<string>('../../../../assets/shop/*.webp', { eager: true, query: '?url', import: 'default' });

/** The photo of a shop product (StoreOption.image), the same files as in the phone app. */
export const shopPhoto = (name: string) => files[`../../../../assets/shop/${name}.webp`];
