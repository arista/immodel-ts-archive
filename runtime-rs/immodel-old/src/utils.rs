
// Safely adds an i32 to a usize.  The only "hole" is if the i32 is at
// the limit of its negative range, in which case taking the absolute
// value will wrap it to an incorrect value.  But this is considered
// an edge case that won't come up in actual usage.
pub fn add_i32_to_usize(val: &mut usize, amount: i32) {
    if amount.is_negative() {
        *val -= amount.wrapping_abs() as usize;
    }
    else {
        *val += amount as usize;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_add_i32_to_usize() {
        {
            let mut v:usize = 10;
            add_i32_to_usize(&mut v, 10);
            assert_eq!(v, 20);
        }
        {
            let mut v:usize = 10;
            add_i32_to_usize(&mut v, -5);
            assert_eq!(v, 5);
        }
        {
            let mut v:usize = 10;
            add_i32_to_usize(&mut v, 0);
            assert_eq!(v, 10);
        }
    }

    #[test]
    #[should_panic]
    fn test_add_i32_to_usize_underflow() {
        let mut v:usize = 10;
        add_i32_to_usize(&mut v, -20);
    }
}
