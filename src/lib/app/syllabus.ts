import { API_URL } from "./config";

/** The NaCCA curriculum for Basic 7 to 9, as `/syllabus` returns it. */
export type SyllabusSubject = {
  slug: string;
  name: string;
  curriculum: string;
  publisher: string;
  classes: { number: number; name: string; strands: number; indicators: number }[];
};

export type Exemplar = { text: string; figure?: undefined } | { text?: undefined; figure: { src: string; width: number; height: number; alt: string } };
export type Indicator = { code: string; text: string; exemplars: Exemplar[]; competencies: string[] };
export type Standard = { code: string; text: string; indicators: Indicator[] };
export type SubStrand = { number: number; title: string; standards: Standard[] };
export type Strand = { number: number; title: string; subStrands: SubStrand[] };
export type Syllabus = Omit<SyllabusSubject, "classes"> & { classNumber: number; className: string; strands: Strand[] };

export type Unit = SubStrand & { at: string; strand: Strand };

export const CLASSES = [7, 8, 9];
export const classFrom = (param: string | null) => CLASSES.find((c) => String(c) === param) ?? CLASSES[0];
export const figureUrl = (src: string) => `${API_URL}/syllabus/figures/${src}`;
/** A few sub-strands have no title in the printed curriculum. */
export const subStrandTitle = (s: SubStrand) => s.title || `Sub-strand ${s.number}`;
export const unitsOf = (s: Syllabus): Unit[] => s.strands.flatMap((strand) => strand.subStrands.map((x) => ({ ...x, strand, at: `${strand.number}.${x.number}` })));
