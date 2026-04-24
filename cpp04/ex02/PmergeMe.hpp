#ifndef PMERGEME_HPP
#define PMERGEME_HPP

#include <vector>
#include <deque>
#include <iostream>
#include <ctime>

class PmergeMe {
private:
    std::vector<int> vec;
    std::deque<int> deq;

    void mergeInsertSortVector(std::vector<int>& arr);
    void mergeVector(std::vector<int>& arr, std::vector<int>& left, std::vector<int>& right);
    void insertSortVector(std::vector<int>& arr);

    void mergeInsertSortDeque(std::deque<int>& arr);
    void mergeDeque(std::deque<int>& arr, std::deque<int>& left, std::deque<int>& right);
    void insertSortDeque(std::deque<int>& arr);

public:
    PmergeMe();
    PmergeMe(const PmergeMe& other);
    PmergeMe& operator=(const PmergeMe& other);
    ~PmergeMe();

    void sortAndDisplay(int argc, char* argv[]);
};

#endif