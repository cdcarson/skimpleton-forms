export type Primitive = string | number | boolean | bigint | Date | File;

export type FlatObject = { [key: string]: Primitive };

export type FormShape = {
	[key: string]: Primitive | Primitive[] | FlatObject | undefined | null;
};

type Defined<T> = Exclude<T, undefined | null>;

export type FormPaths<T extends FormShape> = {
	[K in keyof T & string]: Defined<T[K]> extends Primitive[]
		? K
		: Defined<T[K]> extends FlatObject
			? `${K}.${keyof Defined<T[K]> & string}`
			: K;
}[keyof T & string];
