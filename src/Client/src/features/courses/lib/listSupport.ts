import { env } from '@/lib/env'

// الباك الحالي (feature/courses/main 3aab4dd): GetCoursesRequest موجود بفلاتره، لكن الـ controller
// لا يستقبله (يرسل new GetCoursesPageQuery())، فكل فلتر ورقم صفحة يُتجاهل، ولا يرجع page.
// لذلك نخفي الفلاتر والتنقل بين الصفحات مع الباك الحقيقي حتى لا نعرض فلاتر لا تعمل.
// المحاكاة (MSW) تطبّق العقد المقصود، فنُظهرها هناك للاختبار.
// عندما يصلح الباك الـ controller ويرجع page: غيّر القيمة إلى true.
export const COURSE_LIST_QUERY_SUPPORTED: boolean = env.useMocks
