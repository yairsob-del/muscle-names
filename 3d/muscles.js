// The muscles of the 3D mode. Loaded by the page, by test3d.mjs and by the model builder.
export const REGIONS={head:'ראש וצוואר',chest:'חזה ובטן',back:'גב וכתף',arm:'זרוע ואמה',hip:'ישבן ואגן',thigh:'ירך',leg:'שוק'};
// Order inside a region is the order of teaching: outer muscles first, then what lies under them.
export const MUSCLES={
 head:['Masseter','Temporalis','Sternocleidomastoid','Orbicularis oculi','Orbicularis oris','Frontalis','Zygomaticus major','Mentalis','Buccinator','Splenius capitis'],
 chest:['Pectoralis major','Serratus anterior','External oblique','Rectus abdominis','Pectoralis minor','Internal oblique','Transversus abdominis','Quadratus lumborum'],
 back:['Trapezius','Latissimus dorsi','Deltoid','Infraspinatus','Teres major','Rhomboid major','Supraspinatus','Teres minor','Levator scapulae','Rhomboid minor','Subscapularis'],
 arm:['Biceps brachii','Triceps brachii','Brachioradialis','Brachialis','Pronator teres','Flexor carpi radialis','Palmaris longus','Flexor carpi ulnaris','Extensor digitorum','Extensor carpi radialis','Extensor carpi ulnaris','Anconeus','Coracobrachialis','Flexor digitorum superficialis','Flexor digitorum profundus','Flexor pollicis longus','Supinator','Pronator quadratus'],
 hip:['Gluteus maximus','Gluteus medius','Tensor fasciae latae','Iliopsoas','Gluteus minimus','Piriformis','Obturator internus','Quadratus femoris'],
 thigh:['Rectus femoris','Vastus lateralis','Vastus medialis','Sartorius','Gracilis','Adductor longus','Pectineus','Biceps femoris','Semitendinosus','Semimembranosus','Adductor magnus','Vastus intermedius','Adductor brevis'],
 leg:['Gastrocnemius','Soleus','Tibialis anterior','Extensor digitorum longus','Fibularis longus','Plantaris','Fibularis brevis','Extensor hallucis longus','Popliteus','Tibialis posterior','Flexor digitorum longus','Flexor hallucis longus'],
};
export const LIST=Object.values(MUSCLES).flat();
export const regionOf=n=>Object.keys(MUSCLES).find(r=>MUSCLES[r].includes(n));
// Muscles the 2D game does not teach. Actions were checked against OpenStax A&P 2e (11.3-11.6) and Wikipedia.
export const DEEP={
 'Buccinator':'מצמיד את הלחי, כמו בנשיפה ובמציצה',
 'Splenius capitis':'מיישר את הראש לאחור ומסובב אותו לאותו צד',
 'Pectoralis minor':'מושך את השכמה קדימה ולמטה',
 'Internal oblique':'מסובב את הגו לאותו צד ומטה אותו הצידה',
 'Transversus abdominis':'מהדק את הבטן פנימה',
 'Quadratus lumborum':'מטה את הגו הצידה',
 'Supraspinatus':'עוזר להרים את הזרוע הצידה',
 'Teres minor':'מסובב את הזרוע החוצה',
 'Levator scapulae':'מרים את השכמה',
 'Rhomboid minor':'מקרב את השכמה אל עמוד השדרה',
 'Subscapularis':'מסובב את הזרוע פנימה',
 'Coracobrachialis':'מכופף את הזרוע בכתף ומקרב אותה לגוף',
 'Flexor digitorum superficialis':'מכופף את ארבע אצבעות היד במפרק האמצעי',
 'Flexor digitorum profundus':'מכופף את ארבע אצבעות היד עד הקצה',
 'Flexor pollicis longus':'מכופף את קצה האגודל',
 'Supinator':'מסובב את כף היד כלפי מעלה',
 'Pronator quadratus':'מסובב את כף היד כלפי מטה',
 'Gluteus minimus':'מרחיק את הירך הצידה ומסובב אותה פנימה',
 'Piriformis':'מסובב את הירך החוצה',
 'Obturator internus':'מסובב את הירך החוצה',
 'Quadratus femoris':'מסובב את הירך החוצה ומקרב אותה',
 'Vastus intermedius':'מיישר את הברך',
 'Adductor brevis':'מקרב את הירך לקו האמצע',
 'Fibularis brevis':'מטה את כף הרגל החוצה',
 'Extensor hallucis longus':'מיישר את הבוהן הגדולה',
 'Popliteus':'משחרר את הברך הישרה כדי שתוכל להתכופף',
 'Tibialis posterior':'מטה את כף הרגל פנימה ומוריד אותה',
 'Flexor digitorum longus':'מכופף את ארבע הבהונות הקטנות',
 'Flexor hallucis longus':'מכופף את הבוהן הגדולה',
};
// Origin and insertion: only muscles whose marks in the model agree with the sources above. In others the marks are reversed, partial, wrong, or too small to see on a phone.
export const ATTACH=['Adductor longus','Adductor magnus','Anconeus','Brachialis','Deltoid','Gluteus medius','Infraspinatus','Masseter','Pectineus','Tibialis anterior','Triceps brachii','Temporalis','Sternocleidomastoid','Supraspinatus','Subscapularis','Teres minor','Levator scapulae','Pronator quadratus','Popliteus','Quadratus femoris'];
