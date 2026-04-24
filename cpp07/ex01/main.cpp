#include <iostream>
#include "Iter.hpp"




void increment(int &element) {
    element += 1;
}

int main() {
    int intArray[] = {1, 2, 3, 4, 5};
    size_t intArrayLength = sizeof(intArray) / sizeof(intArray[0]);

    std::cout << "Original int array: ";
    iter(intArray, intArrayLength, printElement<int>);
    std::cout << std::endl;

    iter(intArray, intArrayLength, increment);

    std::cout << "After increment: ";
    iter(intArray, intArrayLength, printElement<int>);
    std::cout << std::endl;

    std::string strArray[] = {"Hello", "World", "C++", "Template"};
    size_t strArrayLength = sizeof(strArray) / sizeof(strArray[0]);

    std::cout << "Original string array: ";
    iter(strArray, strArrayLength, printElement<std::string>);
    std::cout << std::endl;

    return 0;
}