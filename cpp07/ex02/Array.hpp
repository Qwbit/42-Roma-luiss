#ifndef ARRAY_HPP
#define ARRAY_HPP

#include <stdexcept> 

template <typename T>
class Array {
private:
    T* _elements;      
    unsigned int _size; 
public:
    Array();
    Array(unsigned int n);
    Array(const Array& other);
    Array& operator=(const Array& other);
    ~Array();
    T& operator[](unsigned int index);

    unsigned int size() const;
};

#include "Array.tpp"

#endif 