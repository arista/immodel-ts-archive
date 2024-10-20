mod usize_m1 {
    // Represents either a usize, or -1.  Some sorting algorithms that
    // operate over usize may temporarily require the use of a -1 value.

    use std::cmp::{Ordering, PartialEq, PartialOrd};

    #[derive(Debug, Clone, Copy)]
    pub enum UsizeM1 {
        Minus1,
        Usize(usize),
    }

    impl UsizeM1 {
        pub fn as_usize(&self) -> usize {
            match self {
                UsizeM1::Minus1 => panic!("Cannot convert UsizeM1 with value -1 to usize"),
                UsizeM1::Usize(v) => *v,
            }
        }
    }

    impl From<usize> for UsizeM1 {
        fn from(v: usize) -> Self {
            UsizeM1::Usize(v)
        }
    }

    impl From<i32> for UsizeM1 {
        fn from(v: i32) -> Self {
            if v == -1 {
                UsizeM1::Minus1
            } else {
                UsizeM1::Usize(usize::try_from(v).unwrap())
            }
        }
    }

    impl PartialEq for UsizeM1 {
        fn eq(&self, other: &Self) -> bool {
            match self {
                UsizeM1::Minus1 => match other {
                    UsizeM1::Minus1 => true,
                    UsizeM1::Usize(_) => false,
                },
                UsizeM1::Usize(v1) => match other {
                    UsizeM1::Minus1 => false,
                    UsizeM1::Usize(v2) => v1.eq(v2),
                },
            }
        }
    }

    impl PartialOrd for UsizeM1 {
        fn partial_cmp(&self, other: &Self) -> Option<Ordering> {
            match self {
                UsizeM1::Minus1 => match other {
                    UsizeM1::Minus1 => Some(Ordering::Equal),
                    UsizeM1::Usize(_) => Some(Ordering::Less),
                },
                UsizeM1::Usize(v1) => match other {
                    UsizeM1::Minus1 => Some(Ordering::Greater),
                    UsizeM1::Usize(v2) => v1.partial_cmp(v2),
                },
            }
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn from() {
            {
                let v = UsizeM1::from(-1);
                assert_eq!(v, UsizeM1::Minus1)
            }
            {
                let v = UsizeM1::from(0);
                assert_eq!(v, UsizeM1::Usize(0))
            }
            {
                let v = UsizeM1::from(1);
                assert_eq!(v, UsizeM1::Usize(1))
            }
            {
                let u: usize = 1000;
                let v = UsizeM1::from(u);
                assert_eq!(v, UsizeM1::Usize(u))
            }
        }

        #[test]
        #[should_panic]
        fn from_neg() {
            let _ = UsizeM1::from(-2);
        }

        #[test]
        fn ord() {
            {
                let v1 = UsizeM1::from(-1);
                let v2 = UsizeM1::from(-1);
                assert!(v1 == v2);
                assert!(v1 >= v2);
                assert!(v1 <= v2);
                assert!(!(v1 != v2));
                assert!(!(v1 > v2));
                assert!(!(v1 < v2));
            }
            {
                let v1 = UsizeM1::from(0);
                let v2 = UsizeM1::from(0);
                assert!(v1 == v2);
                assert!(v1 >= v2);
                assert!(v1 <= v2);
                assert!(!(v1 != v2));
                assert!(!(v1 > v2));
                assert!(!(v1 < v2));
            }
            {
                let v1 = UsizeM1::from(1);
                let v2 = UsizeM1::from(1);
                assert!(v1 == v2);
                assert!(v1 >= v2);
                assert!(v1 <= v2);
                assert!(!(v1 != v2));
                assert!(!(v1 > v2));
                assert!(!(v1 < v2));
            }
            {
                let v1 = UsizeM1::from(1);
                let v2 = UsizeM1::from(2);
                assert!(!(v1 == v2));
                assert!(!(v1 >= v2));
                assert!(v1 <= v2);
                assert!(v1 != v2);
                assert!(!(v1 > v2));
                assert!(v1 < v2);
            }
            {
                let v1 = UsizeM1::from(2);
                let v2 = UsizeM1::from(1);
                assert!(!(v1 == v2));
                assert!(v1 >= v2);
                assert!(!(v1 <= v2));
                assert!(v1 != v2);
                assert!(v1 > v2);
                assert!(!(v1 < v2));
            }
            {
                let v1 = UsizeM1::from(-1);
                let v2 = UsizeM1::from(2);
                assert!(!(v1 == v2));
                assert!(!(v1 >= v2));
                assert!(v1 <= v2);
                assert!(v1 != v2);
                assert!(!(v1 > v2));
                assert!(v1 < v2);
            }
            {
                let v1 = UsizeM1::from(2);
                let v2 = UsizeM1::from(-1);
                assert!(!(v1 == v2));
                assert!(v1 >= v2);
                assert!(!(v1 <= v2));
                assert!(v1 != v2);
                assert!(v1 > v2);
                assert!(!(v1 < v2));
            }
        }

        #[test]
        fn as_usize() {
            {
                let v = UsizeM1::from(0);
                assert_eq!(v.as_usize(), 0);
            }
            {
                let v = UsizeM1::from(1);
                assert_eq!(v.as_usize(), 1);
            }
            {
                let v = UsizeM1::from(2);
                assert_eq!(v.as_usize(), 2);
            }
        }

        #[test]
        #[should_panic]
        fn as_usize_m1() {
            let _ = UsizeM1::from(-1).as_usize();
        }
    }
}

mod search_bounds {
    use super::usize_m1::UsizeM1;

    pub struct SearchBounds {
        pub low: UsizeM1,
        pub high: UsizeM1,
    }

    impl SearchBounds {
        pub fn from_length(length: usize) -> Self {
            Self {
                low: UsizeM1::from(-1),
                high: UsizeM1::from(length),
            }
        }

        pub fn is_empty(&self) -> bool {
            match self.low {
                UsizeM1::Minus1 => match self.high {
                    UsizeM1::Minus1 => true,
                    UsizeM1::Usize(l) => l == 0,
                },
                UsizeM1::Usize(l) => match self.high {
                    UsizeM1::Minus1 => true,
                    UsizeM1::Usize(h) => l + 1 >= h,
                },
            }
        }

        pub fn get_mid(&self) -> UsizeM1 {
            match self.low {
                UsizeM1::Minus1 => match self.high {
                    UsizeM1::Minus1 => UsizeM1::Minus1,
                    UsizeM1::Usize(l) => {
                        if l == 0 {
                            UsizeM1::Minus1
                        } else {
                            UsizeM1::Usize((l - 1) / 2)
                        }
                    }
                },
                UsizeM1::Usize(l) => match self.high {
                    UsizeM1::Minus1 => {
                        if l == 0 {
                            UsizeM1::Minus1
                        } else {
                            UsizeM1::Usize((l - 1) / 2)
                        }
                    }
                    UsizeM1::Usize(h) => UsizeM1::Usize((l + h) / 2),
                },
            }
        }
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        #[test]
        fn from_length() {
            let v = SearchBounds::from_length(10);
            assert_eq!(v.low, UsizeM1::Minus1);
            assert_eq!(v.high, UsizeM1::Usize(10));
        }

        #[test]
        fn is_empty() {
            assert!(SearchBounds::from_length(0).is_empty());
            assert!(!SearchBounds::from_length(1).is_empty());

            {
                let mut v1 = SearchBounds::from_length(3);
                assert!(!v1.is_empty());
                v1.low = UsizeM1::from(2);
                assert!(v1.is_empty());
                v1.low = UsizeM1::from(3);
                assert!(v1.is_empty());
                v1.low = UsizeM1::from(4);
                assert!(v1.is_empty());
                v1.high = UsizeM1::from(6);
                assert!(!v1.is_empty());
            }
        }

        #[test]
        fn get_mid() {
            assert_eq!(SearchBounds::from_length(0).get_mid(), UsizeM1::from(-1));
            assert_eq!(SearchBounds::from_length(1).get_mid(), UsizeM1::from(0));
            assert_eq!(SearchBounds::from_length(2).get_mid(), UsizeM1::from(0));
            assert_eq!(SearchBounds::from_length(3).get_mid(), UsizeM1::from(1));

            {
                let mut v1 = SearchBounds::from_length(3);
                assert_eq!(v1.get_mid(), UsizeM1::from(1));
                v1.high = UsizeM1::from(8);
                assert_eq!(v1.get_mid(), UsizeM1::from(3));
                v1.low = UsizeM1::from(0);
                assert_eq!(v1.get_mid(), UsizeM1::from(4));
                v1.low = UsizeM1::from(1);
                assert_eq!(v1.get_mid(), UsizeM1::from(4));
                v1.low = UsizeM1::from(2);
                assert_eq!(v1.get_mid(), UsizeM1::from(5));
            }
        }
    }
}

pub mod sorting {
    use super::search_bounds::SearchBounds;
    use super::usize_m1::UsizeM1;
    use std::cmp::Ordering;

    pub trait Sorted<K> {
        fn get_length(&self) -> usize;
        fn get_key(&self, ix: usize) -> &K;
        fn compare_keys(&self, key1: &K, key2: &K) -> Ordering;

        fn is_empty(&self) -> bool {
            self.get_length() == 0
        }
    }

    // Returns the index of the element with the given key, or the
    // point where it should be inserted if not found.  Its behavior
    // is undefined if there are multiple elements with the same key,
    pub fn insertion_point<S, K>(sorted: &S, key: &K) -> usize
    where
        S: Sorted<K>,
    {
        let mut range = SearchBounds::from_length(sorted.get_length());
        while !range.is_empty() {
            let mid = range.get_mid();
            let mid_key = sorted.get_key(mid.as_usize());
            match sorted.compare_keys(key, mid_key) {
                Ordering::Less => range.high = mid,
                Ordering::Greater => range.low = mid,
                Ordering::Equal => return mid.as_usize(),
            }
        }
        range.high.as_usize()
    }

    // Returns the index of the first element whose key is greater
    // than the given key.  Returns None if there are no such
    // elements.
    pub fn index_of_gt<S, K>(sorted: &S, key: &K) -> Option<usize>
    where
        S: Sorted<K>,
    {
        let length = sorted.get_length();
        let mut range = SearchBounds::from_length(length);
        while !range.is_empty() {
            let mid = range.get_mid();
            let cmp1 = if mid > UsizeM1::from(0) {
                sorted.compare_keys(key, sorted.get_key(mid.as_usize() - 1))
            } else {
                Ordering::Greater
            };
            let cmp2 = if mid < UsizeM1::from(length) {
                sorted.compare_keys(key, sorted.get_key(mid.as_usize()))
            } else {
                Ordering::Less
            };
            if cmp2 == Ordering::Greater || cmp2 == Ordering::Equal {
                range.low = mid;
            } else if cmp1 == Ordering::Less {
                range.high = mid;
            } else {
                return Some(mid.as_usize());
            }
        }
        None
    }

    // Returns the index of the first element whose key is greater
    // than or equal to the given key.  Returns None if there are no
    // such elements.
    pub fn index_of_ge<S, K>(sorted: &S, key: &K) -> Option<usize>
    where
        S: Sorted<K>,
    {
        let length = sorted.get_length();
        let mut range = SearchBounds::from_length(length);
        while !range.is_empty() {
            let mid = range.get_mid();
            let cmp1 = if mid > UsizeM1::from(0) {
                sorted.compare_keys(key, sorted.get_key(mid.as_usize() - 1))
            } else {
                Ordering::Greater
            };
            let cmp2 = if mid < UsizeM1::from(length) {
                sorted.compare_keys(key, sorted.get_key(mid.as_usize()))
            } else {
                Ordering::Less
            };
            if cmp2 == Ordering::Greater {
                range.low = mid;
            } else if cmp1 == Ordering::Less || cmp1 == Ordering::Equal {
                range.high = mid;
            } else {
                return Some(mid.as_usize());
            }
        }
        None
    }

    // Returns the index of the last element whose key is less than
    // the given key.  Returns None if there are no such elements.
    pub fn index_of_lt<S, K>(sorted: &S, key: &K) -> Option<usize>
    where
        S: Sorted<K>,
    {
        let length = sorted.get_length();
        let mut range = SearchBounds::from_length(length);
        while !range.is_empty() {
            let mid = range.get_mid();
            let cmp1 = if mid >= UsizeM1::from(0) {
                sorted.compare_keys(key, sorted.get_key(mid.as_usize()))
            } else {
                Ordering::Greater
            };
            let cmp2 = if mid < UsizeM1::from(length - 1) {
                sorted.compare_keys(key, sorted.get_key(mid.as_usize() + 1))
            } else {
                Ordering::Less
            };
            if cmp2 == Ordering::Greater {
                range.low = mid;
            } else if cmp1 == Ordering::Less || cmp1 == Ordering::Equal {
                range.high = mid;
            } else {
                return Some(mid.as_usize());
            }
        }
        None
    }

    // Returns the index of the last element whose key is less than or
    // equal to the given key.  Returns None if there are no such
    // elements.
    pub fn index_of_le<S, K>(sorted: &S, key: &K) -> Option<usize>
    where
        S: Sorted<K>,
    {
        let length = sorted.get_length();
        let mut range = SearchBounds::from_length(length);
        while !range.is_empty() {
            let mid = range.get_mid();
            let cmp1 = if mid >= UsizeM1::from(0) {
                sorted.compare_keys(key, sorted.get_key(mid.as_usize()))
            } else {
                Ordering::Greater
            };
            let cmp2 = if mid < UsizeM1::from(length - 1) {
                sorted.compare_keys(key, sorted.get_key(mid.as_usize() + 1))
            } else {
                Ordering::Less
            };
            if cmp2 == Ordering::Greater || cmp2 == Ordering::Equal {
                range.low = mid;
            } else if cmp1 == Ordering::Less {
                range.high = mid;
            } else {
                return Some(mid.as_usize());
            }
        }
        None
    }

    #[cfg(test)]
    mod tests {
        use super::*;

        struct SortedI32<'a> {
            arr: &'a [i32],
        }

        impl<'a> SortedI32<'a> {
            fn new(arr: &'a [i32]) -> SortedI32<'a> {
                SortedI32 { arr }
            }
        }

        impl<'a> Sorted<i32> for SortedI32<'a> {
            fn get_length(&self) -> usize {
                self.arr.len()
            }

            fn get_key(&self, ix: usize) -> &i32 {
                &self.arr[ix]
            }

            fn compare_keys(&self, key1: &i32, key2: &i32) -> Ordering {
                if *key1 < *key2 {
                    Ordering::Less
                } else if *key1 > *key2 {
                    Ordering::Greater
                } else {
                    Ordering::Equal
                }
            }
        }

        #[test]
        fn test_insertion_point() {
            {
                // empty array should return 0
                let s = SortedI32::new(&[]);
                assert_eq!(0, insertion_point(&s, &3));
            }
            {
                // array with one element should return 0 or 1
                let s = SortedI32::new(&[3]);
                assert_eq!(0, insertion_point(&s, &2));
                assert_eq!(0, insertion_point(&s, &3));
                assert_eq!(1, insertion_point(&s, &4));
            }
            {
                // array with multiple elements should return the expected
                // values
                let s = SortedI32::new(&[2, 5, 8, 9, 9, 10, 12, 13]);
                let expected = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 5, 6, 6, 7, 8, 8];
                assert_eq!(expected[0], insertion_point(&s, &0));
                assert_eq!(expected[1], insertion_point(&s, &1));
                assert_eq!(expected[2], insertion_point(&s, &2));
                assert_eq!(expected[3], insertion_point(&s, &3));
                assert_eq!(expected[4], insertion_point(&s, &4));
                assert_eq!(expected[5], insertion_point(&s, &5));
                assert_eq!(expected[6], insertion_point(&s, &6));
                assert_eq!(expected[7], insertion_point(&s, &7));
                assert_eq!(expected[8], insertion_point(&s, &8));
                assert_eq!(expected[9], insertion_point(&s, &9));
                assert_eq!(expected[10], insertion_point(&s, &10));
                assert_eq!(expected[11], insertion_point(&s, &11));
                assert_eq!(expected[12], insertion_point(&s, &12));
                assert_eq!(expected[13], insertion_point(&s, &13));
                assert_eq!(expected[14], insertion_point(&s, &14));
                assert_eq!(expected[15], insertion_point(&s, &15));
            }
        }

        #[test]
        fn test_index_of_gt() {
            {
                // empty array should return None
                let s = SortedI32::new(&[]);
                assert_eq!(Option::None, index_of_gt(&s, &3));
            }
            {
                // array with one element should return 0 or 1
                let s = SortedI32::new(&[20]);
                assert_eq!(None, index_of_gt(&s, &30));
                assert_eq!(None, index_of_gt(&s, &20));
                assert_eq!(Some(0), index_of_gt(&s, &10));
            }
            {
                // array with multiple unique elements
                let s = SortedI32::new(&[10, 20, 30, 40, 50, 60, 70]);
                assert_eq!(None, index_of_gt(&s, &75));
                assert_eq!(None, index_of_gt(&s, &80));
                assert_eq!(Some(4), index_of_gt(&s, &40));
                assert_eq!(Some(4), index_of_gt(&s, &45));
            }
            {
                // array with multiple non-unique elements
                let s = SortedI32::new(&[10, 20, 30, 30, 30, 30, 40, 50, 50, 50, 50, 60, 70]);
                assert_eq!(Some(0), index_of_gt(&s, &0));
                assert_eq!(Some(0), index_of_gt(&s, &5));
                assert_eq!(Some(1), index_of_gt(&s, &10));
                assert_eq!(Some(1), index_of_gt(&s, &15));
                assert_eq!(Some(2), index_of_gt(&s, &20));
                assert_eq!(Some(2), index_of_gt(&s, &25));
                assert_eq!(Some(6), index_of_gt(&s, &30));
                assert_eq!(Some(6), index_of_gt(&s, &35));
                assert_eq!(Some(7), index_of_gt(&s, &40));
                assert_eq!(Some(7), index_of_gt(&s, &45));
                assert_eq!(Some(11), index_of_gt(&s, &50));
                assert_eq!(Some(11), index_of_gt(&s, &55));
                assert_eq!(Some(12), index_of_gt(&s, &60));
                assert_eq!(Some(12), index_of_gt(&s, &65));
                assert_eq!(None, index_of_gt(&s, &70));
            }
        }

        #[test]
        fn test_index_of_ge() {
            {
                // empty array should return None
                let s = SortedI32::new(&[]);
                assert_eq!(Option::None, index_of_ge(&s, &3));
            }
            {
                // array with one element
                let s = SortedI32::new(&[20]);
                assert_eq!(None, index_of_ge(&s, &30));
                assert_eq!(Some(0), index_of_ge(&s, &20));
                assert_eq!(Some(0), index_of_ge(&s, &10));
            }
            {
                // array with multiple unique elements
                let s = SortedI32::new(&[10, 20, 30, 40, 50, 60, 70]);
                assert_eq!(None, index_of_ge(&s, &75));
                assert_eq!(None, index_of_ge(&s, &80));
                assert_eq!(Some(0), index_of_ge(&s, &5));
                assert_eq!(Some(0), index_of_ge(&s, &10));
                assert_eq!(Some(3), index_of_ge(&s, &40));
                assert_eq!(Some(4), index_of_ge(&s, &45));
                assert_eq!(Some(6), index_of_ge(&s, &70));
            }
            {
                // array with multiple non-unique elements
                let s = SortedI32::new(&[10, 20, 30, 30, 30, 30, 40, 50, 50, 50, 50, 60, 70]);
                assert_eq!(Some(0), index_of_ge(&s, &0));
                assert_eq!(Some(0), index_of_ge(&s, &5));
                assert_eq!(Some(0), index_of_ge(&s, &10));
                assert_eq!(Some(1), index_of_ge(&s, &15));
                assert_eq!(Some(1), index_of_ge(&s, &20));
                assert_eq!(Some(2), index_of_ge(&s, &25));
                assert_eq!(Some(2), index_of_ge(&s, &30));
                assert_eq!(Some(6), index_of_ge(&s, &35));
                assert_eq!(Some(6), index_of_ge(&s, &40));
                assert_eq!(Some(7), index_of_ge(&s, &45));
                assert_eq!(Some(7), index_of_ge(&s, &50));
                assert_eq!(Some(11), index_of_ge(&s, &55));
                assert_eq!(Some(11), index_of_ge(&s, &60));
                assert_eq!(Some(12), index_of_ge(&s, &65));
                assert_eq!(Some(12), index_of_ge(&s, &70));
            }
        }

        #[test]
        fn test_index_of_lt() {
            {
                // empty array should return None
                let s = SortedI32::new(&[]);
                assert_eq!(Option::None, index_of_lt(&s, &3));
            }
            {
                // array with one element should return 0 or 1
                let s = SortedI32::new(&[20]);
                assert_eq!(None, index_of_lt(&s, &13));
                assert_eq!(None, index_of_lt(&s, &20));
                assert_eq!(Some(0), index_of_lt(&s, &25));
            }
            {
                // array with multiple unique elements
                let s = SortedI32::new(&[10, 20, 30, 40, 50, 60, 70]);
                assert_eq!(None, index_of_lt(&s, &10));
                assert_eq!(None, index_of_lt(&s, &5));
                assert_eq!(Some(0), index_of_lt(&s, &15));
                assert_eq!(Some(6), index_of_lt(&s, &75));
                assert_eq!(Some(2), index_of_lt(&s, &40));
            }
            {
                // array with multiple non-unique elements
                let s = SortedI32::new(&[10, 20, 30, 30, 30, 30, 40, 50, 50, 50, 50, 60, 70]);
                assert_eq!(None, index_of_lt(&s, &0));
                assert_eq!(None, index_of_lt(&s, &5));
                assert_eq!(None, index_of_lt(&s, &10));
                assert_eq!(Some(0), index_of_lt(&s, &15));
                assert_eq!(Some(0), index_of_lt(&s, &20));
                assert_eq!(Some(1), index_of_lt(&s, &25));
                assert_eq!(Some(1), index_of_lt(&s, &30));
                assert_eq!(Some(5), index_of_lt(&s, &35));
                assert_eq!(Some(5), index_of_lt(&s, &40));
                assert_eq!(Some(6), index_of_lt(&s, &45));
                assert_eq!(Some(6), index_of_lt(&s, &50));
                assert_eq!(Some(10), index_of_lt(&s, &55));
                assert_eq!(Some(10), index_of_lt(&s, &60));
                assert_eq!(Some(11), index_of_lt(&s, &65));
                assert_eq!(Some(11), index_of_lt(&s, &70));
                assert_eq!(Some(12), index_of_lt(&s, &75));
            }
        }

        #[test]
        fn test_index_of_le() {
            {
                // empty array should return None
                let s = SortedI32::new(&[]);
                assert_eq!(Option::None, index_of_le(&s, &3));
            }
            {
                // array with one element should return 0 or 1
                let s = SortedI32::new(&[20]);
                assert_eq!(None, index_of_le(&s, &13));
                assert_eq!(Some(0), index_of_le(&s, &20));
                assert_eq!(Some(0), index_of_le(&s, &25));
            }
            {
                // array with multiple unique elements
                let s = SortedI32::new(&[10, 20, 30, 40, 50, 60, 70]);
                assert_eq!(None, index_of_le(&s, &5));
                assert_eq!(Some(0), index_of_le(&s, &10));
                assert_eq!(Some(0), index_of_le(&s, &15));
                assert_eq!(Some(6), index_of_le(&s, &70));
                assert_eq!(Some(6), index_of_le(&s, &75));
                assert_eq!(Some(3), index_of_le(&s, &40));
                assert_eq!(Some(3), index_of_le(&s, &45));
            }
            {
                // array with multiple non-unique elements
                let s = SortedI32::new(&[10, 20, 30, 30, 30, 30, 40, 50, 50, 50, 50, 60, 70]);
                assert_eq!(None, index_of_le(&s, &0));
                assert_eq!(None, index_of_le(&s, &5));
                assert_eq!(Some(0), index_of_le(&s, &10));
                assert_eq!(Some(0), index_of_le(&s, &15));
                assert_eq!(Some(1), index_of_le(&s, &20));
                assert_eq!(Some(1), index_of_le(&s, &25));
                assert_eq!(Some(5), index_of_le(&s, &30));
                assert_eq!(Some(5), index_of_le(&s, &35));
                assert_eq!(Some(6), index_of_le(&s, &40));
                assert_eq!(Some(6), index_of_le(&s, &45));
                assert_eq!(Some(10), index_of_le(&s, &50));
                assert_eq!(Some(10), index_of_le(&s, &55));
                assert_eq!(Some(11), index_of_le(&s, &60));
                assert_eq!(Some(11), index_of_le(&s, &65));
                assert_eq!(Some(12), index_of_le(&s, &70));
                assert_eq!(Some(12), index_of_le(&s, &75));
            }
        }
    }
}

mod sort_query {
    use super::sorting::{index_of_ge, index_of_gt, index_of_le, index_of_lt, Sorted};

    // Specifies a "query" used to iterate over a sorted list.
    // Defines multiple convenience constructors
    pub struct SortQuery<'a, K> {
        direction: SortQueryDirection,
        lower_bound: Option<SortQueryBound<'a, K>>,
        upper_bound: Option<SortQueryBound<'a, K>>,
    }

    #[derive(Debug, Clone, Copy, PartialEq, Eq)]
    pub enum SortQueryDirection {
        Forward,
        Reverse,
    }

    #[derive(Debug, Clone, Copy, PartialEq, Eq)]
    pub struct SortQueryBound<'a, K> {
        bound: &'a K,
        inclusive: bool,
    }

    impl<'a, K> SortQuery<'a, K> {
        pub fn gt(k: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Forward,
                lower_bound: Some(SortQueryBound {
                    bound: k,
                    inclusive: false,
                }),
                upper_bound: None,
            }
        }

        pub fn ge(k: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Forward,
                lower_bound: Some(SortQueryBound {
                    bound: k,
                    inclusive: true,
                }),
                upper_bound: None,
            }
        }

        pub fn lt(k: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Forward,
                lower_bound: None,
                upper_bound: Some(SortQueryBound {
                    bound: k,
                    inclusive: false,
                }),
            }
        }

        pub fn le(k: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Forward,
                lower_bound: None,
                upper_bound: Some(SortQueryBound {
                    bound: k,
                    inclusive: true,
                }),
            }
        }

        pub fn between_exclusive(lower: &'a K, upper: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Forward,
                lower_bound: Some(SortQueryBound {
                    bound: lower,
                    inclusive: false,
                }),
                upper_bound: Some(SortQueryBound {
                    bound: upper,
                    inclusive: false,
                }),
            }
        }

        pub fn between_inclusive(lower: &'a K, upper: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Forward,
                lower_bound: Some(SortQueryBound {
                    bound: lower,
                    inclusive: true,
                }),
                upper_bound: Some(SortQueryBound {
                    bound: upper,
                    inclusive: true,
                }),
            }
        }

        pub fn between_exclude_upper(lower: &'a K, upper: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Forward,
                lower_bound: Some(SortQueryBound {
                    bound: lower,
                    inclusive: true,
                }),
                upper_bound: Some(SortQueryBound {
                    bound: upper,
                    inclusive: false,
                }),
            }
        }

        pub fn between_exclude_lower(lower: &'a K, upper: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Forward,
                lower_bound: Some(SortQueryBound {
                    bound: lower,
                    inclusive: false,
                }),
                upper_bound: Some(SortQueryBound {
                    bound: upper,
                    inclusive: true,
                }),
            }
        }

        pub fn gt_reverse(k: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Reverse,
                lower_bound: Some(SortQueryBound {
                    bound: k,
                    inclusive: false,
                }),
                upper_bound: None,
            }
        }

        pub fn ge_reverse(k: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Reverse,
                lower_bound: Some(SortQueryBound {
                    bound: k,
                    inclusive: true,
                }),
                upper_bound: None,
            }
        }

        pub fn lt_reverse(k: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Reverse,
                lower_bound: None,
                upper_bound: Some(SortQueryBound {
                    bound: k,
                    inclusive: false,
                }),
            }
        }

        pub fn le_reverse(k: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Reverse,
                lower_bound: None,
                upper_bound: Some(SortQueryBound {
                    bound: k,
                    inclusive: true,
                }),
            }
        }

        pub fn between_exclusive_reverse(lower: &'a K, upper: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Reverse,
                lower_bound: Some(SortQueryBound {
                    bound: lower,
                    inclusive: false,
                }),
                upper_bound: Some(SortQueryBound {
                    bound: upper,
                    inclusive: false,
                }),
            }
        }

        pub fn between_inclusive_reverse(lower: &'a K, upper: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Reverse,
                lower_bound: Some(SortQueryBound {
                    bound: lower,
                    inclusive: true,
                }),
                upper_bound: Some(SortQueryBound {
                    bound: upper,
                    inclusive: true,
                }),
            }
        }

        pub fn between_exclude_upper_reverse(lower: &'a K, upper: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Reverse,
                lower_bound: Some(SortQueryBound {
                    bound: lower,
                    inclusive: true,
                }),
                upper_bound: Some(SortQueryBound {
                    bound: upper,
                    inclusive: false,
                }),
            }
        }

        pub fn between_exclude_lower_reverse(lower: &'a K, upper: &'a K) -> SortQuery<'a, K> {
            SortQuery {
                direction: SortQueryDirection::Reverse,
                lower_bound: Some(SortQueryBound {
                    bound: lower,
                    inclusive: false,
                }),
                upper_bound: Some(SortQueryBound {
                    bound: upper,
                    inclusive: true,
                }),
            }
        }

        pub fn to_sort_query_result<S>(&self, sorted: &S) -> SortQueryResult
        where
            S: Sorted<K>,
        {
            if sorted.is_empty() {
                return SortQueryResult {
                    direction: self.direction,
                    range: None,
                };
            }

            let lower: Option<usize> = match self.lower_bound {
                None => Some(0),
                Some(SortQueryBound { bound, inclusive }) => match inclusive {
                    true => index_of_ge(sorted, bound),
                    false => index_of_gt(sorted, bound),
                },
            };

            let upper: Option<usize> = match self.upper_bound {
                None => Some(sorted.get_length()),
                Some(SortQueryBound { bound, inclusive }) => match inclusive {
                    true => match index_of_le(sorted, bound) {
                        None => None,
                        Some(v) => Some(v + 1),
                    },
                    false => match index_of_lt(sorted, bound) {
                        None => None,
                        Some(v) => Some(v + 1),
                    },
                },
            };

            if lower.is_none() || upper.is_none() {
                SortQueryResult {
                    direction: self.direction,
                    range: None,
                }
            } else {
                SortQueryResult {
                    direction: self.direction,
                    range: Some(SortQueryResultRange {
                        lower: lower.unwrap(),
                        upper: upper.unwrap(),
                    }),
                }
            }
        }
    }

    // The result of a SortQuery executed over a sorted list.  If the
    // range is None, then the result is empty.
    #[derive(Debug, Clone, Copy, PartialEq, Eq)]
    pub struct SortQueryResult {
        direction: SortQueryDirection,
        range: Option<SortQueryResultRange>,
    }

    // The range starts at lower and ends at the element before upper
    #[derive(Debug, Clone, Copy, PartialEq, Eq)]
    pub struct SortQueryResultRange {
        lower: usize,
        upper: usize,
    }

    #[cfg(test)]
    mod tests {
        use super::*;
        use std::cmp::Ordering;

        struct SortedI32<'a> {
            arr: &'a [i32],
        }

        impl<'a> SortedI32<'a> {
            fn new(arr: &'a [i32]) -> SortedI32<'a> {
                SortedI32 { arr }
            }
        }

        impl<'a> Sorted<i32> for SortedI32<'a> {
            fn get_length(&self) -> usize {
                self.arr.len()
            }

            fn get_key(&self, ix: usize) -> &i32 {
                &self.arr[ix]
            }

            fn compare_keys(&self, key1: &i32, key2: &i32) -> Ordering {
                if *key1 < *key2 {
                    Ordering::Less
                } else if *key1 > *key2 {
                    Ordering::Greater
                } else {
                    Ordering::Equal
                }
            }
        }

        fn s<'a>() -> SortedI32<'a> {
            SortedI32::new(&[10, 20, 30, 30, 30, 30, 40, 50, 50, 50, 50, 60, 70])
        }

        #[test]
        fn gt() {
            let s = s();
            {
                let r = SortQuery::gt(&30).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange {
                            lower: 6,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::gt(&20).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange {
                            lower: 2,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::gt(&60).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange {
                            lower: 12,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::gt(&70).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn gt_reverse() {
            let s = s();
            {
                let r = SortQuery::gt_reverse(&30).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange {
                            lower: 6,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::gt_reverse(&20).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange {
                            lower: 2,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::gt_reverse(&60).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange {
                            lower: 12,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::gt_reverse(&70).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn ge() {
            let s = s();
            {
                let r = SortQuery::ge(&30).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange {
                            lower: 2,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::ge(&20).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange {
                            lower: 1,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::ge(&60).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange {
                            lower: 11,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::ge(&70).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange {
                            lower: 12,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::ge(&80).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn ge_reverse() {
            let s = s();
            {
                let r = SortQuery::ge_reverse(&30).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange {
                            lower: 2,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::ge_reverse(&20).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange {
                            lower: 1,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::ge_reverse(&60).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange {
                            lower: 11,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::ge_reverse(&70).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange {
                            lower: 12,
                            upper: 13,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::ge_reverse(&80).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn lt() {
            let s = s();
            {
                let r = SortQuery::lt(&30).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange { lower: 0, upper: 2 }),
                    }
                );
            }
            {
                let r = SortQuery::lt(&50).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange { lower: 0, upper: 7 }),
                    }
                );
            }
            {
                let r = SortQuery::lt(&20).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange { lower: 0, upper: 1 }),
                    }
                );
            }
            {
                let r = SortQuery::lt(&5).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn lt_reverse() {
            let s = s();
            {
                let r = SortQuery::lt_reverse(&30).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange { lower: 0, upper: 2 }),
                    }
                );
            }
            {
                let r = SortQuery::lt_reverse(&50).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange { lower: 0, upper: 7 }),
                    }
                );
            }
            {
                let r = SortQuery::lt_reverse(&20).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange { lower: 0, upper: 1 }),
                    }
                );
            }
            {
                let r = SortQuery::lt_reverse(&5).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn le() {
            let s = s();
            {
                let r = SortQuery::le(&30).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange { lower: 0, upper: 6 }),
                    }
                );
            }
            {
                let r = SortQuery::le(&50).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange {
                            lower: 0,
                            upper: 11,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::le(&20).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange { lower: 0, upper: 2 }),
                    }
                );
            }
            {
                let r = SortQuery::le(&5).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn le_reverse() {
            let s = s();
            {
                let r = SortQuery::le_reverse(&30).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange { lower: 0, upper: 6 }),
                    }
                );
            }
            {
                let r = SortQuery::le_reverse(&50).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange {
                            lower: 0,
                            upper: 11,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::le_reverse(&20).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange { lower: 0, upper: 2 }),
                    }
                );
            }
            {
                let r = SortQuery::le_reverse(&5).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn between_exclusive() {
            let s = s();
            {
                let r = SortQuery::between_exclusive(&30, &70).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange {
                            lower: 6,
                            upper: 12,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::between_exclusive(&0, &10).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: None,
                    }
                );
            }
            {
                let r = SortQuery::between_exclusive(&70, &80).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn between_inclusive() {
            let s = s();
            {
                let r = SortQuery::between_inclusive(&30, &60).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange {
                            lower: 2,
                            upper: 12,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::between_inclusive(&0, &5).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: None,
                    }
                );
            }
            {
                let r = SortQuery::between_inclusive(&75, &80).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn between_exclude_upper() {
            let s = s();
            {
                let r = SortQuery::between_exclude_upper(&30, &60).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange {
                            lower: 2,
                            upper: 11,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::between_exclude_upper(&0, &10).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: None,
                    }
                );
            }
            {
                let r = SortQuery::between_exclude_upper(&75, &80).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn between_exclude_lower() {
            let s = s();
            {
                let r = SortQuery::between_exclude_lower(&30, &60).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: Some(SortQueryResultRange {
                            lower: 6,
                            upper: 12,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::between_exclude_lower(&0, &5).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: None,
                    }
                );
            }
            {
                let r = SortQuery::between_exclude_lower(&70, &80).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Forward,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn between_exclusive_reverse() {
            let s = s();
            {
                let r = SortQuery::between_exclusive_reverse(&30, &70).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange {
                            lower: 6,
                            upper: 12,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::between_exclusive_reverse(&0, &10).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: None,
                    }
                );
            }
            {
                let r = SortQuery::between_exclusive_reverse(&70, &80).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn between_inclusive_reverse() {
            let s = s();
            {
                let r = SortQuery::between_inclusive_reverse(&30, &60).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange {
                            lower: 2,
                            upper: 12,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::between_inclusive_reverse(&0, &5).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: None,
                    }
                );
            }
            {
                let r = SortQuery::between_inclusive_reverse(&75, &80).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn between_exclude_upper_reverse() {
            let s = s();
            {
                let r = SortQuery::between_exclude_upper_reverse(&30, &60).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange {
                            lower: 2,
                            upper: 11,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::between_exclude_upper_reverse(&0, &10).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: None,
                    }
                );
            }
            {
                let r = SortQuery::between_exclude_upper_reverse(&75, &80).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: None,
                    }
                );
            }
        }

        #[test]
        fn between_exclude_lower_reverse() {
            let s = s();
            {
                let r = SortQuery::between_exclude_lower_reverse(&30, &60).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: Some(SortQueryResultRange {
                            lower: 6,
                            upper: 12,
                        }),
                    }
                );
            }
            {
                let r = SortQuery::between_exclude_lower_reverse(&0, &5).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: None,
                    }
                );
            }
            {
                let r = SortQuery::between_exclude_lower_reverse(&70, &80).to_sort_query_result(&s);
                assert_eq!(
                    r,
                    SortQueryResult {
                        direction: SortQueryDirection::Reverse,
                        range: None,
                    }
                );
            }
        }
    }
}
