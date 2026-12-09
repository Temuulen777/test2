-- Cake details from the shop page (nomaddspace.com): the feature text and nutrition per 100 g.
alter table public.cakes add column nutrition jsonb;  -- {"water":42.2,"fat":21.51,"sugar":23.57,"kcal":318.8}

update public.cakes c set feature_mn = v.mn, feature_en = v.en, nutrition = v.n::jsonb
from (values
  ('real-tiramisu',
   'Маскарпон бяслаг, зөөлөн сүүн кремийг шоколад, кофены амттай чийглэг кекстэй хослуулсан сонгодог амттан. Баярын ширээний чимэг, аманд зөөлөн уусах мэдрэмжийг төрүүлнэ.',
   'A classic: mascarpone and soft milk cream with a moist chocolate-and-coffee sponge. It melts in the mouth and dresses up the holiday table.',
   '{"water":42.20,"fat":21.51,"sugar":23.57,"kcal":318.8}'),
  ('strawberry',
   'Хөвсгөр сүүн крем, гүзээлзгэнийн чанамлыг зөөлөн, чийглэг кекстэй хослуулсан жимслэг бялуу. Шинэхэн гүзээлзгэнэ, цасан цагаан кремээр чимэглэсэн тул шинэ жилийн баярын ширээний тань өнгөлөг сонголт байх болно.',
   'A fruity cake of fluffy milk cream and strawberry jam on a soft, moist sponge. Topped with fresh strawberries and snow-white cream, it brings colour to the New Year table.',
   '{"water":45.18,"fat":24.28,"sugar":17.76,"kcal":328.2}'),
  ('rich-cheese',
   'Крем чийзний өндөр агууламжтай, аманд зөөлөн уусах баялаг амттай бялуу. Oreo жигнэмгийн суурь нь чийзний амтыг улам тодотгож, баярын ширээнд сонгодог амтыг нэмнэ.',
   'Rich in cream cheese, with a deep flavour that melts in the mouth. The Oreo cookie base brings out the cheese: a classic for the holiday table.',
   '{"water":14.79,"fat":25.12,"sugar":20.45,"kcal":378.78}'),
  ('oreo',
   'Өндөр агууламжтай, чанартай какаоны баялаг амтыг Oreo жигнэмгийн үйрмэгтэй зөөлөн сүүн кремээр тодотгосон. Хүүхэд, томчуудын дуртай танил амтыг баярын ширээндээ нэмээрэй.',
   'The rich taste of high-quality cocoa, lifted by soft milk cream with Oreo cookie crumbs. A familiar favourite of children and grown-ups for the holiday table.',
   '{"water":30.18,"fat":26.18,"sugar":29.35,"kcal":381.9}'),
  ('matilda',
   'Бельгийн хар шоколад, чанартай какаоны баялаг амтыг Ghana шоколадан гар урлалын чимэглэлээр тодотгосон. БНСУ-ын Coffee Namu сүлжээ салбаруудын борлуулалтаараа тэргүүлдэг бялуу бөгөөд шоколаданд дурлагсдын баярын сонголт.',
   'Belgian dark chocolate and fine cocoa, finished with handmade Ghana chocolate decoration. The best-selling cake in Coffee Namu''s Korean shops, and the holiday pick for chocolate lovers.',
   '{"water":35.11,"fat":28.27,"sugar":19.80,"kcal":375.8}'),
  ('gangnam-passion',
   'Буйлс самрын гурил, хушга, лууван, синнамоны өвөрмөц зохицлыг луувангийн чанамал, зөөлөн чийз болон сүүн кремээр баяжуулсан. Синнамоны анхилуун үнэр нь өвлийн баярын уур амьсгалтай төгс нийцнэ.',
   'Almond flour, walnuts, carrot and cinnamon, layered with carrot jam, soft cheese and milk cream. The warm scent of cinnamon suits the winter holidays perfectly.',
   '{"water":37.37,"fat":28.84,"sugar":21.55,"kcal":354.0}'),
  ('choco-blue-velvet',
   'Бельгийн сүүн шоколадны баялаг амт, зөөлөн сүүн крем, хөвсгөр шоколадтай кексийг нэрсний чанамлын жимслэг амттай хослуулсан. Шоколад, жимсний амтын шинэлэг зохицлыг шинэ жилийн баярын ширээндээ нэмэх онцгой сонголт.',
   'Rich Belgian milk chocolate, soft milk cream and a fluffy chocolate sponge, paired with fruity blueberry jam. A fresh mix of chocolate and fruit for the New Year table.',
   '{"water":38.13,"fat":20.90,"sugar":28.38,"kcal":346.5}'),
  ('red-velvet',
   'Чийглэг улаан кексийг сүүн зайрмаг санагдуулам зөөлөн чийз болон сүүн кремтэй хослуулсан. Улаан, цагаан өнгөний дэгжин зохицол нь шинэ жилийн баярын ширээг чимэх онцгой сонголт.',
   'A moist red sponge with soft cheese and milk cream that recall ice cream. Its elegant red and white make it a special choice for the New Year table.',
   '{"water":35.11,"fat":28.27,"sugar":20.51,"kcal":375.8}')
) as v(slug, mn, en, n)
where c.slug = v.slug;
