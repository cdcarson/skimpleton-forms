export type Primitive = string | number | boolean | bigint | Date | File;

export type FlatObject = { [key: string]: Primitive };

export type FormShape = {
	[key: string]: Primitive | Primitive[] | FlatObject;
};

export type FormPaths<T extends FormShape> = {
	[K in keyof T & string]: T[K] extends Primitive[]
		? K
		: T[K] extends FlatObject
			? `${K}.${keyof T[K] & string}`
			: K;
}[keyof T & string];
